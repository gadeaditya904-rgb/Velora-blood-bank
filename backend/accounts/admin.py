from django.contrib import admin

from .models import GoogleIdentity


@admin.register(GoogleIdentity)
class GoogleIdentityAdmin(admin.ModelAdmin):
    list_display = ("user", "google_sub", "created_at")
    search_fields = ("user__email", "google_sub")
