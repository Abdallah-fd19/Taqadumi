from rest_framework import serializers
from .models import Food, NutritionLog, NutritionLogEntry


class FoodSerializer(serializers.ModelSerializer):
    class Meta:
        model = Food
        fields = [
            'id', 'name', 'brand',
            'calories_per_100g', 'protein_per_100g', 'carbs_per_100g',
            'fat_per_100g', 'fiber_per_100g',
            'is_custom', 'created_by', 'created_at'
        ]
        read_only_fields = ['id', 'created_by', 'created_at']


class NutritionLogEntrySerializer(serializers.ModelSerializer):
    food = FoodSerializer(read_only=True)
    food_id = serializers.UUIDField(write_only=True)

    class Meta:
        model = NutritionLogEntry
        fields = ['id', 'food', 'food_id', 'meal_type', 'quantity_g', 'created_at']
        read_only_fields = ['id', 'created_at']


class NutritionLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = NutritionLog
        fields = ['id', 'date', 'notes', 'created_at', 'updated_at']
        read_only_fields = ['id', 'created_at', 'updated_at']
