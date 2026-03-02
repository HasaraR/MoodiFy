import tensorflowjs as tfjs
import tensorflow as tf
import os

# Load your trained Python model
model_path = 'saved_model/mood_model.keras'
if not os.path.exists(model_path):
    print(f"Error: Model not found at {model_path}. Run train.py first.")
    exit(1)

model = tf.keras.models.load_model(model_path)

# Output directory
output_dir = '../public/models/mood-detection'
os.makedirs(output_dir, exist_ok=True)

# Convert and save to public/models/mood-detection/
tfjs.converters.save_keras_model(
    model,
    output_dir
)

print(f"✅ Model converted and saved to {output_dir}/")
print("   Your Next.js app can now load it — 404 error will be gone!")
