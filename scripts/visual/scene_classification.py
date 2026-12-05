#!/usr/bin/env python3
\"\"\"
Classify scenes in video using simple heuristics and color analysis.
Usage: python scene_classification.py <video_path> [--interval N] [--output-dir DIR]
\"\"\"

import cv2
import os
import argparse
import sys
import json
import numpy as np

def scene_classification(video_path, interval=30, output_dir='scene_classification'):
    \"\"\"Classify scenes in video frames.\"\"\"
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
    print(f'Classification interval: every {interval} frames')
    
    scene_data = []
    frame_count = 0
    
    while True:
        ret, frame = cap.read()
        if not ret:
            break
        
        if frame_count % interval == 0:
            timestamp = frame_count / fps
            
            # Convert to different color spaces
            hsv = cv2.cvtColor(frame, cv2.COLOR_BGR2HSV)
            gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
            
            # Calculate features
            brightness = float(np.mean(hsv[:, :, 2]))
            saturation = float(np.mean(hsv[:, :, 1]))
            
            # Edge density (indicates detail/complexity)
            edges = cv2.Canny(gray, 50, 150)
            edge_density = float(np.sum(edges > 0) / (width * height))
            
            # Color diversity (number of dominant colors)
            # Simplified: count unique hue bins with significant presence
            hist_h = cv2.calcHist([hsv], [0], None, [36], [0, 180])  # 36 bins (5 deg each)
            color_diversity = int(np.sum(hist_h > (width * height * 0.01)))
            
            # Motion blur indicator (Laplacian variance)
            laplacian_var = cv2.Laplacian(gray, cv2.CV_64F).var()
            
            # Simple scene classification rules
            scene_type = 'unknown'
            confidence = 0.0
            
            if brightness < 30:
                scene_type = 'dark/night'
                confidence = 0.8
            elif brightness > 200 and saturation < 50:
                scene_type = 'bright/overexposed'
                confidence = 0.7
            elif saturation > 100 and color_diversity > 10:
                scene_type = 'colorful/vibrant'
                confidence = 0.75
            elif edge_density > 0.15:
                scene_type = 'detailed/complex'
                confidence = 0.7
            elif edge_density < 0.02:
                scene_type = 'simple/minimal'
                confidence = 0.7
            elif laplacian_var < 50:
                scene_type = 'blurry/out_of_focus'
                confidence = 0.8
            elif brightness > 150 and saturation > 50:
                scene_type = 'bright/daylight'
                confidence = 0.7
            else:
                scene_type = 'normal/indoor'
                confidence = 0.5
            
            # Indoor vs outdoor heuristic (blue sky detection)
            # Check upper portion of frame for blue dominance
            upper_region = hsv[:height//3, :]
            blue_mask = cv2.inRange(upper_region, (90, 50, 50), (130, 255, 255))
            blue_ratio = np.sum(blue_mask > 0) / (width * height // 3)
            
            if blue_ratio > 0.3:
                scene_type = 'outdoor'
                confidence = max(confidence, 0.8)
            
            frame_data = {
                'frame': frame_count,
                'timestamp': timestamp,
                'scene_type': scene_type,
                'confidence': confidence,
                'features': {
                    'brightness': brightness,
                    'saturation': saturation,
                    'edge_density': edge_density,
                    'color_diversity': color_diversity,
                    'laplacian_variance': float(laplacian_var),
                    'blue_sky_ratio': float(blue_ratio)
                }
            }
            
            scene_data.append(frame_data)
            
            # Save frame with classification overlay
            overlay = frame.copy()
            cv2.putText(overlay, f'Frame: {frame_count} | Time: {timestamp:.2f}s', (10, 30),
                       cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 255), 2)
            cv2.putText(overlay, f'Scene: {scene_type} ({confidence:.0%})', (10, 60),
                       cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 255, 0), 2)
            cv2.putText(overlay, f'Brightness: {brightness:.1f} | Saturation: {saturation:.1f}', (10, 90),
                       cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 255), 2)
            cv2.putText(overlay, f'Edge Density: {edge_density:.3f} | Color Diversity: {color_diversity}', (10, 120),
                       cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 255), 2)
            
            cv2.imwrite(os.path.join(output_dir, f'frame_{frame_count:06d}_scene.jpg'), overlay)
        
        frame_count += 1
        if frame_count % 100 == 0:
            print(f'  Processed {frame_count}/{total_frames} frames...')
    
    cap.release()
    
    # Count scene types
    scene_counts = {}
    for d in scene_data:
        st = d['scene_type']
        scene_counts[st] = scene_counts.get(st, 0) + 1
    
    summary = {
        'total_frames_analyzed': len(scene_data),
        'scene_distribution': scene_counts,
        'frame_data': scene_data
    }
    
    # Save to JSON
    with open(os.path.join(output_dir, 'scene_classification.json'), 'w') as f:
        json.dump(summary, f, indent=2)
    
    print(f'\nScene classification complete. Analyzed {len(scene_data)} frames.')
    print(f'Scene distribution: {scene_counts}')
    print(f'Results saved to {output_dir}/')
    return scene_data

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='Classify scenes in video')
    parser.add_argument('video_path', help='Path to video file')
    parser.add_argument('--interval', type=int, default=30, help='Frame interval for analysis')
    parser.add_argument('--output-dir', default='scene_classification', help='Output directory')
    
    args = parser.parse_args()
    scene_classification(args.video_path, args.interval, args.output_dir)
