from django.contrib import admin
from .models import Food, NutritionLog, NutritionLogEntry

admin.site.register(Food)
admin.site.register(NutritionLog)
admin.site.register(NutritionLogEntry)
