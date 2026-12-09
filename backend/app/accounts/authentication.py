from rest_framework.authentication import BaseAuthentication
from rest_framework import exceptions

from .models import ApiKey


class ApiKeyAuthentication(BaseAuthentication):
    """
    Authentification par clé d'API longue durée.

    Header attendu : `Authorization: ApiKey <cle_brute>`

    La clé donne les mêmes droits que le compte (Company) auquel elle est rattachée.
    Elle est distincte du `Token` de session web (dj-rest-auth) et peut être
    révoquée ou expirer indépendamment.
    """

    keyword = "ApiKey"

    def authenticate(self, request):
        auth = request.META.get("HTTP_AUTHORIZATION", "").split()
        if not auth or auth[0].lower() != self.keyword.lower():
            return None  # laisse les autres classes d'auth essayer
        if len(auth) != 2:
            raise exceptions.AuthenticationFailed("Header invalide. Format attendu : ApiKey <cle>")
        raw_key = auth[1]
        user, api_key = ApiKey.authenticate(raw_key)
        if user is None:
            raise exceptions.AuthenticationFailed("Clé API invalide, expirée ou révoquée")
        return (user, api_key)

    def authenticate_header(self, request):
        return self.keyword
