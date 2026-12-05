#!/usr/bin/env python3
\"\"\"
Detect blur in video frames using Laplacian variance.
Usage: python blur_detection.py <video_path> [--threshold N] [--interval N] [--output-dir DIR]
\"\"\"

import cv2
import os
import argparse
import sys
import json
import numpy as np

def blur_detection(video_path, threshold=100.0, interval=1, output_dir='blur_detection'):
    \"\"\"Detect blur in video frames using Laplacian variance.\"\"\"
    if not os.path.exists(video_path):
        print(f'Error: Video file not found: {video_path}')
        return []
    
    os.makedirs(output_dir, exist_ok=True)
    
    cap = cv2.VideoCapture(video_path)
    if not cap.isOpened():
        print(f'Error: Could not open video: {video_path}')
        return []
    
    fps = cap.get(cv2.CAP_PROP_FPS)
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    
    print(f'Video: {video_path} ({width}x{height}, {fps:.2f} FPS, {total_frames} frames)')
    print(f'Blur threshold: {threshold}, Interval: {interval}')
    
    blur_data = []
    frame_count = 0
    
    while True:
        ret, frame = cap.read()
        if not ret:
            break
        
        if frame_count % interval == 0:
            timestamp = frame_count / fps
            
            # Convert to grayscale
            gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
            
            # Calculate Laplacian variance (focus measure)
            laplacian = cv2.Laplacian(gray, cv2.CV_64F)
            variance = laplacian.var()
            
            # Also calculate other focus measures
            # Sobel gradient magnitude
            sobel_x = cv2.Sobel(gray, cv2.CV_64F, 1, 0, ksize=3)
            sobel_y = cv2.Sobel(gray, cv2.CV_64F, 0, 1, ksize=3)
            sobel_mag = np.sqrt(sobel_x**2 + sobel_y**2)
            sobel_mean = np.mean(sobel_mag)
            
            # Tenengrad (sum of squared gradients)
            tenengrad = np.sum(sobel_mag**2)
            
            # Brenner focus measure
            brenner = np.sum((gray[:, 2:] - gray[:, :-2])**2)
            
            is_blurry = variance < threshold
            
            frame_data = {
                'frame': frame_count,
                'timestamp': timestamp,
                'laplacian_variance': float(variance),
                'sobel_mean': float(sobel_mean),
                'tenengrad': float(tenengrad),
                'brenner': float(brenner),
                'is_blurry': is_blurry
            }
            
            blur_data.append(frame_data)
            
            # Save frame with blur info overlay
            overlay = frame.copy()
            color = (0, 0, 255) if is_blurry else (0, 255, 0)
            status = 'BLURRY' if is_blurry else 'SHARP'
            cv2.putText(overlay, f'Frame: {frame_count} | Time: {timestamp:.2f}s', (10, 30),
                       cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 255), 2)
            cv2.putText(overlay, f'Laplacian Variance: {variance:.2f} | Threshold: {threshold}', (10, 60),
                       cv2.FONT_HERSHEY_SIMPLEX, 0.7, color, 2)
            cv2.putText(overlay, f'Status: {status}', (10, 90),
                       cv2.FONT_HERSHEY_SIMPLEX, 0.7, color, 2)
            cv2.putText(overlay, f'Sobel Mean: {sobel_mean:.2f}', (10, 120),
                       cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 255), 2)
            
            cv2.imwrite(os.path.join(output_dir, f'frame_{frame_count:06d}_blur.jpg'), overlay)
        
        frame_count += 1
        if frame_count % 100 == 0:
            print(f'  Processed {frame_count}/{total_frames} frames...')
    
    cap.release()
    
    # Calculate statistics
    if blur_data:
        variances = [d['laplacian_variance'] for d in blur_data]
        blurry_count = sum(1 for d in blur_data if d['is_blurry'])
        
        summary = {
            'total_frames_analyzed': len(blur_data),
            'blurry_frames': blurry_count,
            'sharp_frames': len(blur_data) - blurry_count,
            'blur_percentage': (blurry_count / len(blur_data)) * 100,
            'avg_variance': float(np.mean(variances)),
            'min_variance': float(np.min(variances)),
            'max_variance': float(np.max(variances)),
            'threshold': threshold,
            'frame_data': blur_data
        }
    else:
        summary = {
            'total_frames_analyzed': 0,
            'frame_data': []
        }
    
    # Save to JSON
    with open(os.path.join(output_dir, 'blur_detection.json'), 'w') as f:
        json.dump(summary, f, indent=2)
    
    print(f'\nBlur detection complete. Analyzed {len(blur_data)} frames.')
    print(f'Blurry frames: {blurry_count} ({summary.get(\"blur_percentage\", 0):.1f}%)')
    print(f'Results saved to {output_dir}/')
    return blur_data

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='Detect blur in video')
    parser.add_argument('video_path', help='Path to video file')
    parser.add_argument('--threshold', type=float, default=100.0, help='Laplacian variance threshold')
    parser.add_argument('--interval', type=int, default=1, help='Frame interval for analysis')
    parser.add_argument('--output-dir', default='blur_detection', help='Output directory')
    
    args = parser.parse_args()
    blur_detection(args.video_path, args.threshold, args.interval, args.output_dir)
