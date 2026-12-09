from datetime import timedelta

from django.utils import timezone
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated

from .models import ApiKey
from .serializers import ApiKeySerializer, ApiKeyCreateSerializer


class ApiKeyListCreateView(APIView):
    """
    GET  /api/auth/api-keys/        -> liste les clés du compte (sans la clé brute)
    POST /api/auth/api-keys/        -> crée une nouvelle clé ; la clé brute n'est renvoyée QU'UNE FOIS
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        keys = ApiKey.objects.filter(user=request.user)
        return Response(ApiKeySerializer(keys, many=True).data)

    def post(self, request):
        serializer = ApiKeyCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        name = serializer.validated_data['name']
        expires_in_days = serializer.validated_data.get('expires_in_days')
        expires_at = timezone.now() + timedelta(days=expires_in_days) if expires_in_days else None

        api_key, raw_key = ApiKey.generate(user=request.user, name=name, expires_at=expires_at)
        return Response({
            'id': str(api_key.id),
            'name': api_key.name,
            'prefix': api_key.prefix,
            'key': raw_key,  # affiché UNE SEULE FOIS — à stocker côté client maintenant
            'expires_at': api_key.expires_at,
            'created_at': api_key.created_at,
        }, status=201)


class ApiKeyRevokeView(APIView):
    """
    POST /api/auth/api-keys/<id>/revoke/  -> révoque la clé (irréversible)
    DELETE /api/auth/api-keys/<id>/       -> idem
    """
    permission_classes = [IsAuthenticated]

    def _get_key(self, request, key_id):
        try:
            return ApiKey.objects.get(id=key_id, user=request.user)
        except (ApiKey.DoesNotExist, ValueError):
            return None

    def post(self, request, key_id):
        return self._revoke(request, key_id)

    def delete(self, request, key_id):
        return self._revoke(request, key_id)

    def _revoke(self, request, key_id):
        api_key = self._get_key(request, key_id)
        if api_key is None:
            return Response({'error': 'Clé introuvable'}, status=404)
        if api_key.revoked_at is None:
            api_key.revoked_at = timezone.now()
            api_key.save(update_fields=['revoked_at'])
        return Response({'message': 'Clé révoquée', 'id': str(api_key.id), 'revoked_at': api_key.revoked_at})
