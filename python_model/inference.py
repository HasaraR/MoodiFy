import sys
import json
import base64
import numpy as np
import tensorflow as tf
import os

def predict():
    try:
        # Read the base64 string from stdin
        input_data = sys.stdin.read()
        if not input_data:
            print(json.dumps({"error": "No input data provided"}))
            return
            
        # Parse the JSON payload
        payload = json.loads(input_data)
        base64_img = payload.get('image', '')
        
        # Remove data URI prefix if present
        if ',' in base64_img:
            base64_img = base64_img.split(',')[1]
            
        import cv2
        # Decode base64 
        img_data = base64.b64decode(base64_img)
        nparr = np.frombuffer(img_data, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        
        if img is None:
            print(json.dumps({"error": "Failed to decode image"}))
            return
            
        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
        
        # Load Model
        model_path = os.path.join(os.path.dirname(__file__), 'saved_model', 'mood_model.keras')
        if not os.path.exists(model_path):
            print(json.dumps({"error": f"Model not found at {model_path}"}))
            return
            
        # To avoid warning spam, set TF log level
        os.environ['TF_CPP_MIN_LOG_LEVEL'] = '3'
        tf.get_logger().setLevel('ERROR')
        
        model = tf.keras.models.load_model(model_path)
        EMOTIONS = ['Angry', 'Disgust', 'Fear', 'Happy', 'Neutral', 'Sad', 'Surprise']
        
        # Detect Face - Enhanced Robustness
        face_cascades = [
            cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_frontalface_default.xml'),
            cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_frontalface_alt.xml'),
            cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_frontalface_alt2.xml'),
        ]
        
        faces = []
        for cascade in face_cascades:
            # Try with primary parameters (more granular)
            faces = cascade.detectMultiScale(gray, scaleFactor=1.1, minNeighbors=4, minSize=(30, 30))
            if len(faces) > 0:
                break
            # Fallback for tougher detections
            faces = cascade.detectMultiScale(gray, scaleFactor=1.05, minNeighbors=3)
            if len(faces) > 0:
                break
        
        if len(faces) == 0:
            print(json.dumps({"success": False, "error": "No face detected"}))
            return
            
        # Get the largest face
        faces = sorted(faces, key=lambda f: f[2] * f[3], reverse=True)
        fx, fy, fw, fh = faces[0]
        
        # Crop and resize
        face_crop = gray[fy:fy+fh, fx:fx+fw]
        face_resized = cv2.resize(face_crop, (48, 48))
        
        # Format tensor for tf model (1, 48, 48, 1) float32
        face_tensor = face_resized.astype('float32') / 255.0
        face_input = np.expand_dims(face_tensor, axis=(0, -1))
        
        preds = model.predict(face_input, verbose=0)[0]
        idx = int(np.argmax(preds))
        emotion = EMOTIONS[idx]
        confidence = float(preds[idx] * 100)
        
        results = [{
            "emotion": emotion,
            "confidence": confidence,
            "box": {"x": int(fx), "y": int(fy), "w": int(fw), "h": int(fh)}
        }]
            
        # Output clean JSON
        print(json.dumps({"success": True, "results": results}))
        
    except Exception as e:
        print(json.dumps({"error": str(e)}))

if __name__ == '__main__':
    predict()
