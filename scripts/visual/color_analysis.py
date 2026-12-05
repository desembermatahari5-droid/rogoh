#!/usr/bin/env python3
\"\"\"
Analyze color distribution in video frames.
Usage: python color_analysis.py <video_path> [--interval N] [--output-dir DIR]
\"\"\"

import cv2
import os
import argparse
import sys
import json
import numpy as np

def color_analysis(video_path, interval=30, output_dir='color_analysis'):
    \"\"\"Analyze color distribution in video frames.\"\"\"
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
    print(f'Analysis interval: every {interval} frames')
    
    color_data = []
    frame_count = 0
    
    while True:
        ret, frame = cap.read()
        if not ret:
            break
        
        if frame_count % interval == 0:
            timestamp = frame_count / fps
            
            # Convert to different color spaces
            hsv = cv2.cvtColor(frame, cv2.COLOR_BGR2HSV)
            lab = cv2.cvtColor(frame, cv2.COLOR_BGR2LAB)
            
            # Calculate mean and std for each channel
            bgr_mean = cv2.mean(frame)[:3]
            bgr_std = np.std(frame.reshape(-1, 3), axis=0)
            hsv_mean = cv2.mean(hsv)[:3]
            hsv_std = np.std(hsv.reshape(-1, 3), axis=0)
            lab_mean = cv2.mean(lab)[:3]
            lab_std = np.std(lab.reshape(-1, 3), axis=0)
            
            # Dominant colors using k-means (simplified - just histogram peaks)
            # BGR histogram
            hist_b = cv2.calcHist([frame], [0], None, [256], [0, 256])
            hist_g = cv2.calcHist([frame], [1], None, [256], [0, 256])
            hist_r = cv2.calcHist([frame], [2], None, [256], [0, 256])
            
            dominant_b = int(np.argmax(hist_b))
            dominant_g = int(np.argmax(hist_g))
            dominant_r = int(np.argmax(hist_r))
            
            # HSV histogram for hue analysis
            hist_h = cv2.calcHist([hsv], [0], None, [180], [0, 180])
            dominant_h = int(np.argmax(hist_h))
            
            # Brightness (V channel mean)
            brightness = float(hsv_mean[2])
            
            # Saturation (S channel mean)
            saturation = float(hsv_mean[1])
            
            # Color temperature estimation (simplified)
            # Using R/B ratio
            if bgr_mean[0] > 0:
                color_temp_ratio = bgr_mean[2] / bgr_mean[0]
            else:
                color_temp_ratio = 0
            
            frame_data = {
                'frame': frame_count,
                'timestamp': timestamp,
                'bgr_mean': [float(bgr_mean[2]), float(bgr_mean[1]), float(bgr_mean[0])],  # RGB order
                'bgr_std': [float(bgr_std[2]), float(bgr_std[1]), float(bgr_std[0])],
                'hsv_mean': [float(hsv_mean[0]), float(hsv_mean[1]), float(hsv_mean[2])],
                'hsv_std': [float(hsv_std[0]), float(hsv_std[1]), float(hsv_std[2])],
                'lab_mean': [float(lab_mean[0]), float(lab_mean[1]), float(lab_mean[2])],
                'lab_std': [float(lab_std[0]), float(lab_std[1]), float(lab_std[2])],
                'dominant_rgb': [dominant_r, dominant_g, dominant_b],
                'dominant_hue': dominant_h,
                'brightness': brightness,
                'saturation': saturation,
                'color_temp_ratio': color_temp_ratio
            }
            
            color_data.append(frame_data)
            
            # Save frame with color info overlay
            overlay = frame.copy()
            cv2.putText(overlay, f'Frame: {frame_count} | Time: {timestamp:.2f}s', (10, 30),
                       cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 255), 2)
            cv2.putText(overlay, f'Brightness: {brightness:.1f} | Saturation: {saturation:.1f}', (10, 60),
                       cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 255), 2)
            cv2.putText(overlay, f'Dominant RGB: ({dominant_r}, {dominant_g}, {dominant_b})', (10, 90),
                       cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 255), 2)
            cv2.putText(overlay, f'Dominant Hue: {dominant_h}', (10, 120),
                       cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 255), 2)
            
            cv2.imwrite(os.path.join(output_dir, f'frame_{frame_count:06d}_color.jpg'), overlay)
        
        frame_count += 1
        if frame_count % 100 == 0:
            print(f'  Processed {frame_count}/{total_frames} frames...')
    
    cap.release()
    
    # Calculate overall statistics
    if color_data:
        avg_brightness = np.mean([d['brightness'] for d in color_data])
        avg_saturation = np.mean([d['saturation'] for d in color_data])
        avg_dominant_hue = np.mean([d['dominant_hue'] for d in color_data])
        
        summary = {
            'total_frames_analyzed': len(color_data),
            'avg_brightness': float(avg_brightness),
            'avg_saturation': float(avg_saturation),
            'avg_dominant_hue': float(avg_dominant_hue),
            'frame_data': color_data
        }
    else:
        summary = {
            'total_frames_analyzed': 0,
            'frame_data': []
        }
    
    # Save to JSON
    with open(os.path.join(output_dir, 'color_analysis.json'), 'w') as f:
        json.dump(summary, f, indent=2)
    
    print(f'\nColor analysis complete. Analyzed {len(color_data)} frames.')
    print(f'Results saved to {output_dir}/')
    return color_data

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='Analyze color in video')
    parser.add_argument('video_path', help='Path to video file')
    parser.add_argument('--interval', type=int, default=30, help='Frame interval for analysis')
    parser.add_argument('--output-dir', default='color_analysis', help='Output directory')
    
    args = parser.parse_args()
    color_analysis(args.video_path, args.interval, args.output_dir)
