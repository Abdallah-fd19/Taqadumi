from django.urls import path
from .views import (
    FoodListCreateView, FoodDetailView,
    NutritionLogListCreateView, NutritionLogDetailView,
    NutritionLogEntryListCreateView, NutritionLogEntryDetailView,
)

urlpatterns = [
    # Foods
    path('foods/', FoodListCreateView.as_view()),
    path('foods/<uuid:food_id>/', FoodDetailView.as_view()),

    # Logs
    path('logs/', NutritionLogListCreateView.as_view()),
    path('logs/<uuid:log_id>/', NutritionLogDetailView.as_view()),
    path('logs/<uuid:log_id>/entries/', NutritionLogEntryListCreateView.as_view()),
    path('logs/<uuid:log_id>/entries/<uuid:entry_id>/', NutritionLogEntryDetailView.as_view()),
]
