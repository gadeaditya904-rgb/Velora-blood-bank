import uuid

import requests
from django.conf import settings
from django.contrib.auth import authenticate, get_user_model
from django.db import IntegrityError, transaction
from google.auth.exceptions import GoogleAuthError
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken

from .models import GoogleIdentity
from .serializers import EmailLoginSerializer, GoogleCredentialSerializer, RegistrationSerializer


User = get_user_model()


def user_payload(user):
    return {
        "name": user.get_full_name().strip() or user.email.split("@", 1)[0],
        "email": user.email,
        "role": "Staff",
    }


def session_payload(user, http_status=status.HTTP_200_OK):
    refresh = RefreshToken.for_user(user)
    return Response(
        {"token": str(refresh.access_token), "refresh": str(refresh), "user": user_payload(user)},
        status=http_status,
    )


class GoogleLoginView(APIView):
    permission_classes = (AllowAny,)
    throttle_classes = (ScopedRateThrottle,)
    throttle_scope = "google_login"

    def post(self, request):
        serializer = GoogleCredentialSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        if not settings.GOOGLE_CLIENT_ID:
            return Response(
                {"detail": "Google sign-in is not configured on the server."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        try:
            claims = id_token.verify_oauth2_token(
                serializer.validated_data["credential"],
                google_requests.Request(),
                audience=settings.GOOGLE_CLIENT_ID,
            )
        except (ValueError, GoogleAuthError, requests.RequestException):
            return Response(
                {"detail": "Google could not verify this sign-in. Please try again."},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        email = str(claims.get("email", "")).strip().lower()
        google_sub = str(claims.get("sub", "")).strip()
        if claims.get("email_verified") is not True or not email or not google_sub:
            return Response(
                {"detail": "Use a Google account with a verified email address."},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        try:
            with transaction.atomic():
                identity = GoogleIdentity.objects.select_related("user").filter(google_sub=google_sub).first()
                if identity:
                    user = identity.user
                else:
                    # Google has verified this email, so an existing Velora account
                    # with the same email can be linked without trusting browser data.
                    user = User.objects.select_for_update().filter(email__iexact=email).first()
                    if user is None:
                        user = User.objects.create_user(
                            username=f"google_{uuid.uuid4().hex}",
                            email=email,
                            first_name=str(claims.get("given_name", ""))[:150],
                            last_name=str(claims.get("family_name", ""))[:150],
                        )
                    GoogleIdentity.objects.create(user=user, google_sub=google_sub)
        except IntegrityError:
            # A simultaneous first login may create the same identity. Re-read it
            # after the failed transaction rather than issuing a duplicate user.
            identity = GoogleIdentity.objects.select_related("user").filter(google_sub=google_sub).first()
            if identity is None:
                return Response(
                    {"detail": "This Google account could not be linked. Contact your Velora administrator."},
                    status=status.HTTP_409_CONFLICT,
                )
            user = identity.user

        if not user.is_active:
            return Response({"detail": "This Velora account is inactive."}, status=status.HTTP_403_FORBIDDEN)
        return session_payload(user)


class EmailLoginView(APIView):
    permission_classes = (AllowAny,)
    throttle_classes = (ScopedRateThrottle,)
    throttle_scope = "auth_login"

    def post(self, request):
        serializer = EmailLoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        email = serializer.validated_data["email"].strip().lower()
        user_record = User.objects.filter(email__iexact=email).first()
        user = authenticate(
            request,
            username=user_record.username if user_record else email,
            password=serializer.validated_data["password"],
        )
        if user is None or not user.is_active:
            return Response({"detail": "Email or password is incorrect."}, status=status.HTTP_401_UNAUTHORIZED)
        return session_payload(user)


class RegistrationView(APIView):
    permission_classes = (AllowAny,)

    def post(self, request):
        serializer = RegistrationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        values = serializer.validated_data
        email = values["email"].strip().lower()
        if User.objects.filter(email__iexact=email).exists():
            return Response({"detail": "An account with this email already exists."}, status=status.HTTP_409_CONFLICT)
        try:
            user = User.objects.create_user(
                username=f"velora_{uuid.uuid4().hex}",
                email=email,
                password=values["password"],
                first_name=values["name"],
            )
        except IntegrityError:
            return Response({"detail": "An account with this email already exists."}, status=status.HTTP_409_CONFLICT)
        return session_payload(user, status.HTTP_201_CREATED)


class LogoutView(APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request):
        # Access tokens are short-lived and stateless. The frontend clears its
        # stored token on logout; access tokens expire after 20 minutes.
        return Response(status=status.HTTP_204_NO_CONTENT)


class CurrentUserView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request):
        return Response({"user": user_payload(request.user)})
