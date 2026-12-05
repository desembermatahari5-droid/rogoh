#!/usr/bin/env python3
\"\"\"
Detect motion in video using background subtraction.
Usage: python motion_detection.py <video_path> [--threshold N] [--min-area N] [--output-dir DIR]
\"\"\"

import cv2
import os
import argparse
import sys
import json
import numpy as np

def motion_detection(video_path, threshold=25, min_area=500, output_dir='motion'):
    \"\"\"Detect motion in video using background subtraction.\"\"\"
    if not os.path.exists(video_path):
        print(f'Error: Video file not found: {video_path}')
        return []
    
    os.makedirs(output_dir, exist_ok=True)
    
    # Background subtractor
    back_sub = cv2.createBackgroundSubtractorMOG2(history=500, varThreshold=16, detectShadows=True)
    
    cap = cv2.VideoCapture(video_path)
    if not cap.isOpened():
        print(f'Error: Could not open video: {video_path}')
        return []
    
    fps = cap.get(cv2.CAP_PROP_FPS)
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    
    print(f'Video: {video_path} ({width}x{height}, {fps:.2f} FPS, {total_frames} frames)')
    print(f'Threshold: {threshold}, Min area: {min_area}')
    
    motion_events = []
    frame_count = 0
    
    while True:
        ret, frame = cap.read()
        if not ret:
            break
        
        timestamp = frame_count / fps
        
        # Apply background subtraction
        fg_mask = back_sub.apply(frame)
        
        # Threshold to remove shadows
        _, fg_mask = cv2.threshold(fg_mask, threshold, 255, cv2.THRESH_BINARY)
        
        # Morphological operations to clean up
        kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
        fg_mask = cv2.morphologyEx(fg_mask, cv2.MORPH_OPEN, kernel)
        fg_mask = cv2.morphologyEx(fg_mask, cv2.MORPH_CLOSE, kernel)
        
        # Find contours
        contours, _ = cv2.findContours(fg_mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        
        frame_motion = []
        for contour in contours:
            area = cv2.contourArea(contour)
            if area >= min_area:
                x, y, w, h = cv2.boundingRect(contour)
                frame_motion.append({
                    'bbox': [x, y, x+w, y+h],
                    'area': area,
                    'center': [x + w//2, y + h//2]
                })
                cv2.rectangle(frame, (x, y), (x+w, y+h), (0, 255, 0), 2)
                cv2.putText(frame, f'Motion {area:.0f}', (x, y-10),
                           cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 255, 0), 2)
        
        if frame_motion:
            motion_events.append({
                'frame': frame_count,
                'timestamp': timestamp,
                'regions': frame_motion
            })
        
        # Save annotated frame every 30 frames
        if frame_count % 30 == 0:
            cv2.imwrite(os.path.join(output_dir, f'frame_{frame_count:06d}_motion.jpg'), frame)
            # Also save the mask
            cv2.imwrite(os.path.join(output_dir, f'frame_{frame_count:06d}_mask.jpg'), fg_mask)
        
        frame_count += 1
        if frame_count % 100 == 0:
            print(f'  Processed {frame_count}/{total_frames} frames...')
    
    cap.release()
    
    # Save motion events to JSON
    with open(os.path.join(output_dir, 'motion_events.json'), 'w') as f:
        json.dump(motion_events, f, indent=2)
    
    total_regions = sum(len(e['regions']) for e in motion_events)
    print(f'\nMotion detection complete. Found {total_regions} motion regions across {len(motion_events)} frames.')
    print(f'Results saved to {output_dir}/')
    return motion_events

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='Detect motion in video')
    parser.add_argument('video_path', help='Path to video file')
    parser.add_argument('--threshold', type=int, default=25, help='Threshold for foreground mask')
    parser.add_argument('--min-area', type=int, default=500, help='Minimum contour area')
    parser.add_argument('--output-dir', default='motion', help='Output directory')
    
    args = parser.parse_args()
    motion_detection(args.video_path, args.threshold, args.min_area, args.output_dir)
