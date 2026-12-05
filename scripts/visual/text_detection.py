#!/usr/bin/env python3
\"\"\"
Detect text in video frames using OpenCV EAST text detector or Tesseract OCR.
Usage: python text_detection.py <video_path> [--model MODEL] [--confidence N] [--interval N] [--output-dir DIR]
\"\"\"

import cv2
import os
import argparse
import sys
import json
import numpy as np

def text_detection(video_path, model='east', confidence=0.5, interval=30, output_dir='text_detection'):
    \"\"\"Detect text in video frames.\"\"\"
    if not os.path.exists(video_path):
        print(f'Error: Video file not found: {video_path}')
        return []
    
    os.makedirs(output_dir, exist_ok=True)
    
    # Load EAST text detector
    if model == 'east':
        model_path = 'models/text_detection/frozen_east_text_detection.pb'
        if os.path.exists(model_path):
            net = cv2.dnn.readNet(model_path)
            use_east = True
            print('Loaded EAST text detector')
        else:
            print('EAST model not found, falling back to contour-based detection')
            use_east = False
    else:
        use_east = False
    
    # Try to load Tesseract for OCR
    try:
        import pytesseract
        use_tesseract = True
        print('Tesseract OCR available')
    except ImportError:
        use_tesseract = False
        print('Tesseract not available (install pytesseract and tesseract-ocr)')
    
    cap = cv2.VideoCapture(video_path)
    if not cap.isOpened():
        print(f'Error: Could not open video: {video_path}')
        return []
    
    fps = cap.get(cv2.CAP_PROP_FPS)
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    
    print(f'Video: {video_path} ({width}x{height}, {fps:.2f} FPS, {total_frames} frames)')
    print(f'Model: {model}, Confidence: {confidence}, Interval: {interval}')
    
    text_data = []
    frame_count = 0
    
    # EAST output layer names
    layer_names = [
        'feature_fusion/Conv_7/Sigmoid',
        'feature_fusion/concat_3'
    ]
    
    while True:
        ret, frame = cap.read()
        if not ret:
            break
        
        if frame_count % interval == 0:
            timestamp = frame_count / fps
            orig = frame.copy()
            (H, W) = frame.shape[:2]
            
            # Resize for EAST (must be multiple of 32)
            newW, newH = (320, 320)
            rW, rH = W / float(newW), H / float(newH)
            frame_resized = cv2.resize(frame, (newW, newH))
            
            detections = []
            
            if use_east:
                # EAST text detection
                blob = cv2.dnn.blobFromImage(frame_resized, 1.0, (newW, newH),
                                            (123.68, 116.78, 103.94), swapRB=True, crop=False)
                net.setInput(blob)
                (scores, geometry) = net.forward(layer_names)
                
                (numRows, numCols) = scores.shape[2:4]
                rects = []
                confidences = []
                
                for y in range(0, numRows):
                    scoresData = scores[0, 0, y]
                    xData0 = geometry[0, 0, y]
                    xData1 = geometry[0, 1, y]
                    xData2 = geometry[0, 2, y]
                    xData3 = geometry[0, 3, y]
                    anglesData = geometry[0, 4, y]
                    
                    for x in range(0, numCols):
                        if scoresData[x] < confidence:
                            continue
                        
                        (offsetX, offsetY) = (x * 4.0, y * 4.0)
                        angle = anglesData[x]
                        cos = np.cos(angle)
                        sin = np.sin(angle)
                        
                        h = xData0[x] + xData2[x]
                        w = xData1[x] + xData3[x]
                        
                        endX = int(offsetX + (cos * xData1[x]) + (sin * xData2[x]))
                        endY = int(offsetY - (sin * xData1[x]) + (cos * xData2[x]))
                        startX = int(endX - w)
                        startY = int(endY - h)
                        
                        rects.append((startX, startY, endX, endY))
                        confidences.append(float(scoresData[x]))
                
                # Non-max suppression
                boxes = cv2.dnn.NMSBoxesRotated(rects, confidences, confidence, 0.4)
                
                for i in boxes.flatten() if len(boxes) > 0 else []:
                    (startX, startY, endX, endY) = rects[i]
                    # Scale back to original size
                    startX = int(startX * rW)
                    startY = int(startY * rH)
                    endX = int(endX * rW)
                    endY = int(endY * rH)
                    
                    # Ensure coordinates are within bounds
                    startX = max(0, startX)
                    startY = max(0, startY)
                    endX = min(W, endX)
                    endY = min(H, endY)
                    
                    detection = {
                        'bbox': [startX, startY, endX, endY],
                        'confidence': confidences[i]
                    }
                    
                    # OCR if available
                    if use_tesseract and endX > startX and endY > startY:
                        roi = orig[startY:endY, startX:endX]
                        if roi.size > 0:
                            try:
                                text = pytesseract.image_to_string(roi, config='--psm 7').strip()
                                if text:
                                    detection['text'] = text
                            except:
                                pass
                    
                    detections.append(detection)
                    
                    # Draw on frame
                    cv2.rectangle(orig, (startX, startY), (endX, endY), (0, 255, 0), 2)
                    label = f'Text {confidences[i]:.2f}'
                    if 'text' in detection:
                        label += f': {detection[\"text\"][:30]}'
                    cv2.putText(orig, label, (startX, startY-10),
                               cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 255, 0), 2)
            else:
                # Fallback: contour-based text detection
                gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
                # Morphological operations to find text-like regions
                kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (18, 3))
                grad = cv2.morphologyEx(gray, cv2.MORPH_GRADIENT, kernel)
                _, thresh = cv2.threshold(grad, 0, 255, cv2.THRESH_BINARY | cv2.THRESH_OTSU)
                kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (18, 3))
                closed = cv2.morphologyEx(thresh, cv2.MORPH_CLOSE, kernel)
                
                contours, _ = cv2.findContours(closed, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
                
                for contour in contours:
                    x, y, w, h = cv2.boundingRect(contour)
                    aspect_ratio = w / float(h)
                    area = w * h
                    
                    # Filter for text-like regions
                    if 2 < aspect_ratio < 20 and 100 < area < (W * H * 0.1):
                        detection = {
                            'bbox': [x, y, x+w, y+h],
                            'confidence': 0.5  # Default for contour method
                        }
                        
                        if use_tesseract:
                            roi = orig[y:y+h, x:x+w]
                            if roi.size > 0:
                                try:
                                    text = pytesseract.image_to_string(roi, config='--psm 7').strip()
                                    if text:
                                        detection['text'] = text
                                except:
                                    pass
                        
                        detections.append(detection)
                        cv2.rectangle(orig, (x, y), (x+w, y+h), (0, 255, 0), 2)
                        label = 'Text'
                        if 'text' in detection:
                            label += f': {detection[\"text\"][:30]}'
                        cv2.putText(orig, label, (x, y-10),
                                   cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 255, 0), 2)
            
            frame_data = {
                'frame': frame_count,
                'timestamp': timestamp,
                'detections': detections
            }
            
            text_data.append(frame_data)
            
            # Save annotated frame
            cv2.imwrite(os.path.join(output_dir, f'frame_{frame_count:06d}_text.jpg'), orig)
        
        frame_count += 1
        if frame_count % 100 == 0:
            print(f'  Processed {frame_count}/{total_frames} frames...')
    
    cap.release()
    
    # Save to JSON
    total_detections = sum(len(d['detections']) for d in text_data)
    summary = {
        'total_frames_analyzed': len(text_data),
        'total_text_detections': total_detections,
        'frame_data': text_data
    }
    
    with open(os.path.join(output_dir, 'text_detection.json'), 'w') as f:
        json.dump(summary, f, indent=2)
    
    print(f'\nText detection complete. Found {total_detections} text regions across {len(text_data)} frames.')
    print(f'Results saved to {output_dir}/')
    return text_data

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='Detect text in video')
    parser.add_argument('video_path', help='Path to video file')
    parser.add_argument('--model', default='east', choices=['east', 'contour'], help='Text detection model')
    parser.add_argument('--confidence', type=float, default=0.5, help='Confidence threshold')
    parser.add_argument('--interval', type=int, default=30, help='Frame interval for analysis')
    parser.add_argument('--output-dir', default='text_detection', help='Output directory')
    
    args = parser.parse_args()
    text_detection(args.video_path, args.model, args.confidence, args.interval, args.output_dir)
