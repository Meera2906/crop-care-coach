FROM python:3.11-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY app ./app
COPY models/plant_disease.tflite ./models/plant_disease.tflite

# Fail the image build loudly if the trained TFLite model is missing or empty
RUN test -s /app/models/plant_disease.tflite || (echo "ERROR: models/plant_disease.tflite is missing or empty" >&2 && exit 1)

EXPOSE 8000

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
