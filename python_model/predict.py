import cv2
import numpy as np
import tensorflow as tf
import os

model_path = 'saved_model/mood_model.keras'
if not os.path.exists(model_path):
    print(f"Error: Model not found at {model_path}. Run train.py first.")
    exit(1)

model    = tf.keras.models.load_model(model_path)
EMOTIONS = ['Angry', 'Disgust', 'Fear', 'Happy', 'Neutral', 'Sad', 'Surprise']
EMOJI    = ['😠', '🤢', '😨', '😊', '😐', '😢', '😲']

# Load face cascade classifier
face_cascade_path = cv2.data.haarcascades + 'haarcascade_frontalface_default.xml'
face_cascade = cv2.CascadeClassifier(face_cascade_path)

cap = cv2.VideoCapture(0)
print("🎥 Mood Detective running — press Q to quit")

while True:
    ret, frame = cap.read()
    if not ret:
        break

    gray  = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
    faces = face_cascade.detectMultiScale(gray, 1.3, 5)

    for (x, y, w, h) in faces:
        face        = gray[y:y+h, x:x+w]
        try:
            face        = cv2.resize(face, (48, 48)) / 255.0
        except Exception as e:
            continue
            
        face_input  = np.expand_dims(face, axis=(0, -1))

        preds       = model.predict(face_input, verbose=0)[0]
        idx         = np.argmax(preds)
        emotion     = EMOTIONS[idx]
        emoji       = EMOJI[idx]
        confidence  = preds[idx] * 100

        cv2.rectangle(frame, (x, y), (x+w, y+h), (0, 255, 0), 2)
        cv2.putText(frame, f"{emoji} {emotion} {confidence:.1f}%",
                    (x, y - 10), cv2.FONT_HERSHEY_SIMPLEX, 0.8, (0, 255, 0), 2)

    cv2.imshow('Mood Detective 🔍', frame)
    if cv2.waitKey(1) & 0xFF == ord('q'):
        break

cap.release()
cv2.destroyAllWindows()
