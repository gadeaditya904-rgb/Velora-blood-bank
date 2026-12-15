from django.contrib import admin
from django.http import JsonResponse
from django.urls import include, path


def api_not_found(request, unmatched=""):
    return JsonResponse(
        {"detail": f"API endpoint /api/{unmatched} is not implemented by this authentication-only backend."},
        status=404,
    )


urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/auth/", include("accounts.urls")),
    path("api/<path:unmatched>", api_not_found),
]
