from .models import Food, NutritionLog, NutritionLogEntry
from .serializers import FoodSerializer, NutritionLogSerializer, NutritionLogEntrySerializer
from rest_framework.permissions import IsAuthenticated
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status


class FoodListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    # /foods/
    def get(self, request):
        foods = Food.objects.all()
        serializer = FoodSerializer(foods, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    # /foods/
    def post(self, request):
        serializer = FoodSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save(created_by=request.user, is_custom=True)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class FoodDetailView(APIView):
    permission_classes = [IsAuthenticated]

    # /foods/{food_id}/
    def get(self, request, food_id):
        try:
            food = Food.objects.get(id=food_id)
        except Food.DoesNotExist:
            return Response({"detail": "food does not exist"}, status=status.HTTP_404_NOT_FOUND)
        serializer = FoodSerializer(food)
        return Response(serializer.data, status=status.HTTP_200_OK)

    # /foods/{food_id}/
    def patch(self, request, food_id):
        try:
            food = Food.objects.get(id=food_id, created_by=request.user)
        except Food.DoesNotExist:
            return Response({"detail": "food does not exist"}, status=status.HTTP_404_NOT_FOUND)
        serializer = FoodSerializer(food, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    # /foods/{food_id}/
    def delete(self, request, food_id):
        try:
            food = Food.objects.get(id=food_id, created_by=request.user)
        except Food.DoesNotExist:
            return Response({"detail": "food does not exist"}, status=status.HTTP_404_NOT_FOUND)
        food.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class NutritionLogListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    # /logs/
    def get(self, request):
        logs = NutritionLog.objects.filter(user=request.user)
        serializer = NutritionLogSerializer(logs, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    # /logs/
    def post(self, request):
        serializer = NutritionLogSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save(user=request.user)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class NutritionLogDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get_object(self, log_id, user):
        try:
            return NutritionLog.objects.get(id=log_id, user=user)
        except NutritionLog.DoesNotExist:
            return None

    # /logs/{log_id}/
    def get(self, request, log_id):
        log = self.get_object(log_id, request.user)
        if log is None:
            return Response({"detail": "log does not exist"}, status=status.HTTP_404_NOT_FOUND)
        serializer = NutritionLogSerializer(log)
        return Response(serializer.data, status=status.HTTP_200_OK)

    # /logs/{log_id}/
    def patch(self, request, log_id):
        log = self.get_object(log_id, request.user)
        if log is None:
            return Response({"detail": "log does not exist"}, status=status.HTTP_404_NOT_FOUND)
        serializer = NutritionLogSerializer(log, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    # /logs/{log_id}/
    def delete(self, request, log_id):
        log = self.get_object(log_id, request.user)
        if log is None:
            return Response({"detail": "log does not exist"}, status=status.HTTP_404_NOT_FOUND)
        log.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class NutritionLogEntryListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get_log(self, log_id, user):
        try:
            return NutritionLog.objects.get(id=log_id, user=user)
        except NutritionLog.DoesNotExist:
            return None

    # /logs/{log_id}/entries/
    def get(self, request, log_id):
        log = self.get_log(log_id, request.user)
        if log is None:
            return Response({"detail": "log does not exist"}, status=status.HTTP_404_NOT_FOUND)
        serializer = NutritionLogEntrySerializer(log.entries.all(), many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    # /logs/{log_id}/entries/
    def post(self, request, log_id):
        log = self.get_log(log_id, request.user)
        if log is None:
            return Response({"detail": "log does not exist"}, status=status.HTTP_404_NOT_FOUND)
        serializer = NutritionLogEntrySerializer(data=request.data)
        if serializer.is_valid():
            serializer.save(log=log)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class NutritionLogEntryDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get_object(self, log_id, entry_id, user):
        try:
            return NutritionLogEntry.objects.get(
                id=entry_id,
                log__id=log_id,
                log__user=user
            )
        except NutritionLogEntry.DoesNotExist:
            return None

    # /logs/{log_id}/entries/{entry_id}/
    def patch(self, request, log_id, entry_id):
        entry = self.get_object(log_id, entry_id, request.user)
        if entry is None:
            return Response({"detail": "not found"}, status=status.HTTP_404_NOT_FOUND)
        serializer = NutritionLogEntrySerializer(entry, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    # /logs/{log_id}/entries/{entry_id}/
    def delete(self, request, log_id, entry_id):
        entry = self.get_object(log_id, entry_id, request.user)
        if entry is None:
            return Response({"detail": "not found"}, status=status.HTTP_404_NOT_FOUND)
        entry.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
