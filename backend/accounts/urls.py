from django.urls import path

from .views import CurrentUserView, EmailLoginView, GoogleLoginView, LogoutView, RegistrationView


urlpatterns = [
    path("google/", GoogleLoginView.as_view(), name="google-login"),
    path("login/", EmailLoginView.as_view(), name="email-login"),
    path("register/", RegistrationView.as_view(), name="register"),
    path("logout/", LogoutView.as_view(), name="logout"),
    path("me/", CurrentUserView.as_view(), name="current-user"),
]
