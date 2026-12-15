from django.conf import settings
from django.db import models


class GoogleIdentity(models.Model):
    """Maps Google's stable subject claim to a Velora account."""

    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="google_identity")
    google_sub = models.CharField(max_length=255, unique=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Google identity for {self.user.email}"
