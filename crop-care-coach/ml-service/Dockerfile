FROM python:3.11-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    ENV=production

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY app ./app
COPY models/plant_disease.tflite ./models/plant_disease.tflite

# Fail the image build loudly if the trained TFLite model is missing or empty
RUN test -s /app/models/plant_disease.tflite || (echo "ERROR: models/plant_disease.tflite is missing or empty" >&2 && exit 1)

# Run as non-root user
RUN useradd --create-home --shell /bin/sh appuser && chown -R appuser:appuser /app
USER appuser

EXPOSE 8000

HEALTHCHECK --interval=15s --timeout=5s --start-period=30s --retries=5 \
  CMD python -c "import json,urllib.request,sys; d=json.loads(urllib.request.urlopen('http://127.0.0.1:8000/health', timeout=4).read()); sys.exit(0 if d.get('model_loaded') is True and d.get('mock_mode') is False else 1)"

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
