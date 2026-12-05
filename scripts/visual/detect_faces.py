#!/usr/bin/env python3
\"\"\"
Detect faces in video using Haar cascades or DNN.
Usage: python detect_faces.py <video_path> [--model MODEL] [--confidence N] [--output-dir DIR]
\"\"\"

import cv2
import os
import argparse
import sys
import json

def detect_faces(video_path, model='haar', confidence=0.5, output_dir='faces'):
    \"\"\"Detect faces in video frames.\"\"\"
    if not os.path.exists(video_path):
        print(f'Error: Video file not found: {video_path}')
        return []
    
    os.makedirs(output_dir, exist_ok=True)
    
    if model == 'haar':
        # Haar cascade
        cascade_path = cv2.data.haarcascades + 'haarcascade_frontalface_default.xml'
        face_cascade = cv2.CascadeClassifier(cascade_path)
        use_dnn = False
    elif model == 'dnn':
        # OpenCV DNN face detector
        model_path = 'models/face_detection/opencv_face_detector_uint8.pb'
        config_path = 'models/face_detection/opencv_face_detector.pbtxt'
        if os.path.exists(model_path) and os.path.exists(config_path):
            net = cv2.dnn.readNetFromTensorflow(model_path, config_path)
            use_dnn = True
        else:
            print('DNN model files not found, falling back to Haar cascade')
            cascade_path = cv2.data.haarcascades + 'haarcascade_frontalface_default.xml'
            face_cascade = cv2.CascadeClassifier(cascade_path)
            use_dnn = False
    else:
        print(f'Unknown model: {model}. Using Haar cascade.')
        cascade_path = cv2.data.haarcascades + 'haarcascade_frontalface_default.xml'
        face_cascade = cv2.CascadeClassifier(cascade_path)
        use_dnn = False
    
    cap = cv2.VideoCapture(video_path)
    if not cap.isOpened():
        print(f'Error: Could not open video: {video_path}')
        return []
    
    fps = cap.get(cv2.CAP_PROP_FPS)
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    
    print(f'Video: {video_path} ({width}x{height}, {fps:.2f} FPS, {total_frames} frames)')
    print(f'Model: {model}, Confidence: {confidence}')
    
    detections = []
    frame_count = 0
    
    while True:
        ret, frame = cap.read()
        if not ret:
            break
        
        timestamp = frame_count / fps
        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        
        if use_dnn:
            blob = cv2.dnn.blobFromImage(frame, 1.0, (300, 300), [104, 117, 123], False, False)
            net.setInput(blob)
            detections_raw = net.forward()
            
            for i in range(detections_raw.shape[2]):
                conf = detections_raw[0, 0, i, 2]
                if conf > confidence:
                    x1 = int(detections_raw[0, 0, i, 3] * width)
                    y1 = int(detections_raw[0, 0, i, 4] * height)
                    x2 = int(detections_raw[0, 0, i, 5] * width)
                    y2 = int(detections_raw[0, 0, i, 6] * height)
                    
                    detections.append({
                        'frame': frame_count,
                        'timestamp': timestamp,
                        'confidence': float(conf),
                        'bbox': [x1, y1, x2, y2]
                    })
                    cv2.rectangle(frame, (x1, y1), (x2, y2), (0, 255, 0), 2)
                    cv2.putText(frame, f'Face {conf:.2f}', (x1, y1-10),
                               cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 255, 0), 2)
        else:
            faces = face_cascade.detectMultiScale(gray, scaleFactor=1.1, minNeighbors=5, minSize=(30, 30))
            for (x, y, w, h) in faces:
                detections.append({
                    'frame': frame_count,
                    'timestamp': timestamp,
                    'confidence': 1.0,  # Haar doesn't provide confidence
                    'bbox': [x, y, x+w, y+h]
                })
                cv2.rectangle(frame, (x, y), (x+w, y+h), (0, 255, 0), 2)
                cv2.putText(frame, 'Face', (x, y-10),
                           cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 255, 0), 2)
        
        # Save annotated frame every 30 frames
        if frame_count % 30 == 0:
            cv2.imwrite(os.path.join(output_dir, f'frame_{frame_count:06d}_faces.jpg'), frame)
        
        frame_count += 1
        if frame_count % 100 == 0:
            print(f'  Processed {frame_count}/{total_frames} frames...')
    
    cap.release()
    
    # Save detections to JSON
    with open(os.path.join(output_dir, 'face_detections.json'), 'w') as f:
        json.dump(detections, f, indent=2)
    
    print(f'\nFace detection complete. Found {len(detections)} faces across {frame_count} frames.')
    print(f'Results saved to {output_dir}/')
    return detections

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='Detect faces in video')
    parser.add_argument('video_path', help='Path to video file')
    parser.add_argument('--model', default='haar', choices=['haar', 'dnn'], help='Face detection model')
    parser.add_argument('--confidence', type=float, default=0.5, help='Confidence threshold (DNN only)')
    parser.add_argument('--output-dir', default='faces', help='Output directory')
    
    args = parser.parse_args()
    detect_faces(args.video_path, args.model, args.confidence, args.output_dir)
