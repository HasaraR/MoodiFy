import tensorflow as tf
from tensorflow import keras
import matplotlib.pyplot as plt
import os

# ── Settings ──────────────────────────────────────────
IMG_SIZE   = 48
BATCH_SIZE = 64
EPOCHS     = 30
EMOTIONS   = ['angry', 'disgust', 'fear', 'happy', 'neutral', 'sad', 'surprise']

TRAIN_DIR  = 'data/train'
TEST_DIR   = 'data/test'
SAVE_PATH  = 'saved_model/mood_model.keras'

# ── Load Data ─────────────────────────────────────────
print("Loading training data from:", TRAIN_DIR)
train_data = keras.utils.image_dataset_from_directory(
    TRAIN_DIR,
    image_size=(IMG_SIZE, IMG_SIZE),
    batch_size=BATCH_SIZE,
    color_mode='grayscale',
    label_mode='int',
    shuffle=True
)

print("Loading testing data from:", TEST_DIR)
test_data = keras.utils.image_dataset_from_directory(
    TEST_DIR,
    image_size=(IMG_SIZE, IMG_SIZE),
    batch_size=BATCH_SIZE,
    color_mode='grayscale',
    label_mode='int'
)

# Normalize + cache for speed
AUTOTUNE   = tf.data.AUTOTUNE
train_data = train_data.map(lambda x, y: (x / 255.0, y)).cache().prefetch(AUTOTUNE)
test_data  = test_data.map(lambda x, y: (x / 255.0, y)).cache().prefetch(AUTOTUNE)

# ── Build Model ───────────────────────────────────────
model = keras.Sequential([

    # Augmentation
    keras.layers.RandomFlip("horizontal"),
    keras.layers.RandomRotation(0.1),
    keras.layers.RandomZoom(0.1),

    # Block 1
    keras.layers.Conv2D(32, (3,3), activation='relu',
                        padding='same', input_shape=(IMG_SIZE, IMG_SIZE, 1)),
    keras.layers.BatchNormalization(),
    keras.layers.Conv2D(32, (3,3), activation='relu', padding='same'),
    keras.layers.MaxPooling2D(2,2),
    keras.layers.Dropout(0.25),

    # Block 2
    keras.layers.Conv2D(64, (3,3), activation='relu', padding='same'),
    keras.layers.BatchNormalization(),
    keras.layers.Conv2D(64, (3,3), activation='relu', padding='same'),
    keras.layers.MaxPooling2D(2,2),
    keras.layers.Dropout(0.25),

    # Block 3
    keras.layers.Conv2D(128, (3,3), activation='relu', padding='same'),
    keras.layers.BatchNormalization(),
    keras.layers.Conv2D(128, (3,3), activation='relu', padding='same'),
    keras.layers.MaxPooling2D(2,2),
    keras.layers.Dropout(0.25),

    # Classifier
    keras.layers.Flatten(),
    keras.layers.Dense(256, activation='relu'),
    keras.layers.BatchNormalization(),
    keras.layers.Dropout(0.5),
    keras.layers.Dense(7, activation='softmax')   # 7 emotions
])

model.summary()

# ── Compile ───────────────────────────────────────────
model.compile(
    optimizer=keras.optimizers.Adam(learning_rate=0.001),
    loss='sparse_categorical_crossentropy',
    metrics=['accuracy']
)

# ── Callbacks ─────────────────────────────────────────
os.makedirs('saved_model', exist_ok=True)

callbacks = [
    keras.callbacks.ModelCheckpoint(
        SAVE_PATH,
        save_best_only=True,
        monitor='val_accuracy',
        verbose=1
    ),
    keras.callbacks.EarlyStopping(
        patience=7,
        restore_best_weights=True,
        monitor='val_accuracy'
    ),
    keras.callbacks.ReduceLROnPlateau(
        monitor='val_loss',
        factor=0.5,
        patience=3,
        verbose=1
    )
]

# ── Train ─────────────────────────────────────────────
history = model.fit(
    train_data,
    epochs=EPOCHS,
    validation_data=test_data,
    callbacks=callbacks
)

# ── Evaluate ──────────────────────────────────────────
loss, acc = model.evaluate(test_data)
print(f"\n✅ Test Accuracy: {acc * 100:.2f}%")

# ── Plot Results ──────────────────────────────────────
plt.figure(figsize=(12, 4))

plt.subplot(1, 2, 1)
plt.plot(history.history['accuracy'],     label='Train')
plt.plot(history.history['val_accuracy'], label='Validation')
plt.title('Accuracy')
plt.xlabel('Epoch')
plt.legend()

plt.subplot(1, 2, 2)
plt.plot(history.history['loss'],     label='Train')
plt.plot(history.history['val_loss'], label='Validation')
plt.title('Loss')
plt.xlabel('Epoch')
plt.legend()

plt.tight_layout()
plt.savefig('training_results.png')
print("📊 Saved training_results.png")
