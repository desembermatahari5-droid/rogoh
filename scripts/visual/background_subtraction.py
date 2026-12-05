#!/usr/bin/env python3
\"\"\"
Background subtraction in video using MOG2, KNN, or GMG.
Usage: python background_subtraction.py <video_path> [--method METHOD] [--output-dir DIR]
\"\"\"

import cv2
import os
import argparse
import sys
import json
import numpy as np

def background_subtraction(video_path, method='mog2', output_dir='background_subtraction'):
    \"\"\"Perform background subtraction on video.\"\"\"
    if not os.path.exists(video_path):
        print(f'Error: Video file not found: {video_path}')
        return []
    
    os.makedirs(output_dir, exist_ok=True)
    
    # Create background subtractor
    if method == 'mog2':
        back_sub = cv2.createBackgroundSubtractorMOG2(history=500, varThreshold=16, detectShadows=True)
    elif method == 'knn':
        back_sub = cv2.createBackgroundSubtractorKNN(history=500, dist2Threshold=400.0, detectShadows=True)
    elif method == 'gmg':
        # GMG is in cv2.bgsegm module
        try:
            back_sub = cv2.bgsegm.createBackgroundSubtractorGMG()
        except AttributeError:
            print('GMG not available, falling back to MOG2')
            back_sub = cv2.createBackgroundSubtractorMOG2(history=500, varThreshold=16, detectShadows=True)
            method = 'mog2'
    else:
        print(f'Unknown method: {method}, using MOG2')
        back_sub = cv2.createBackgroundSubtractorMOG2(history=500, varThreshold=16, detectShadows=True)
        method = 'mog2'
    
    cap = cv2.VideoCapture(video_path)
    if not cap.isOpened():
        print(f'Error: Could not open video: {video_path}')
        return []
    
    fps = cap.get(cv2.CAP_PROP_FPS)
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    
    print(f'Video: {video_path} ({width}x{height}, {fps:.2f} FPS, {total_frames} frames)')
    print(f'Method: {method}')
    
    bg_data = []
    frame_count = 0
    
    # For background model visualization
    bg_model = None
    
    while True:
        ret, frame = cap.read()
        if not ret:
            break
        
        timestamp = frame_count / fps
        
        # Apply background subtraction
        fg_mask = back_sub.apply(frame)
        
        # Get background model (every 100 frames)
        if frame_count % 100 == 0:
            try:
                bg_model = back_sub.getBackgroundImage()
            except:
                pass
        
        # Threshold to remove shadows (shadows are gray value 127 in MOG2)
        if method in ['mog2', 'knn']:
            _, fg_mask_clean = cv2.threshold(fg_mask, 200, 255, cv2.THRESH_BINARY)
        else:
            _, fg_mask_clean = cv2.threshold(fg_mask, 127, 255, cv2.THRESH_BINARY)
        
        # Morphological operations
        kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
        fg_mask_clean = cv2.morphologyEx(fg_mask_clean, cv2.MORPH_OPEN, kernel)
        fg_mask_clean = cv2.morphologyEx(fg_mask_clean, cv2.MORPH_CLOSE, kernel)
        
        # Find contours
        contours, _ = cv2.findContours(fg_mask_clean, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        
        foreground_objects = []
        for contour in contours:
            area = cv2.contourArea(contour)
            if area >= 500:  # Minimum area filter
                x, y, w, h = cv2.boundingRect(contour)
                foreground_objects.append({
                    'bbox': [x, y, x+w, y+h],
                    'area': float(area),
                    'center': [x + w//2, y + h//2]
                })
        
        # Calculate foreground ratio
        fg_pixels = np.sum(fg_mask_clean > 0)
        fg_ratio = float(fg_pixels / (width * height))
        
        frame_data = {
            'frame': frame_count,
            'timestamp': timestamp,
            'foreground_ratio': fg_ratio,
            'object_count': len(foreground_objects),
            'objects': foreground_objects
        }
        
        bg_data.append(frame_data)
        
        # Save visualizations every 30 frames
        if frame_count % 30 == 0:
            # Original with bounding boxes
            overlay = frame.copy()
            for obj in foreground_objects:
                x1, y1, x2, y2 = obj['bbox']
                cv2.rectangle(overlay, (x1, y1), (x2, y2), (0, 255, 0), 2)
                cv2.putText(overlay, f'Area: {obj[\"area\"]:.0f}', (x1, y1-10),
                           cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 255, 0), 2)
            
            cv2.putText(overlay, f'Frame: {frame_count} | Time: {timestamp:.2f}s', (10, 30),
                       cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 255), 2)
            cv2.putText(overlay, f'FG Ratio: {fg_ratio:.3f} | Objects: {len(foreground_objects)}', (10, 60),
                       cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 255), 2)
            
            cv2.imwrite(os.path.join(output_dir, f'frame_{frame_count:06d}_bgsub.jpg'), overlay)
            
            # Save foreground mask
            cv2.imwrite(os.path.join(output_dir, f'frame_{frame_count:06d}_fgmask.jpg'), fg_mask)
            cv2.imwrite(os.path.join(output_dir, f'frame_{frame_count:06d}_fgmask_clean.jpg'), fg_mask_clean)
            
            # Save background model if available
            if bg_model is not None:
                cv2.imwrite(os.path.join(output_dir, f'frame_{frame_count:06d}_bgmodel.jpg'), bg_model)
        
        frame_count += 1
        if frame_count % 100 == 0:
            print(f'  Processed {frame_count}/{total_frames} frames...')
    
    cap.release()
    
    # Save to JSON
    if bg_data:
        fg_ratios = [d['foreground_ratio'] for d in bg_data]
        obj_counts = [d['object_count'] for d in bg_data]
        
        summary = {
            'total_frames_analyzed': len(bg_data),
            'method': method,
            'avg_foreground_ratio': float(np.mean(fg_ratios)),
            'max_foreground_ratio': float(np.max(fg_ratios)),
            'avg_object_count': float(np.mean(obj_counts)),
            'max_object_count': int(np.max(obj_counts)),
            'frame_data': bg_data
        }
    else:
        summary = {
            'total_frames_analyzed': 0,
            'method': method,
            'frame_data': []
        }
    
    with open(os.path.join(output_dir, 'background_subtraction.json'), 'w') as f:
        json.dump(summary, f, indent=2)
    
    print(f'\nBackground subtraction complete. Analyzed {len(bg_data)} frames.')
    print(f'Results saved to {output_dir}/')
    return bg_data

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='Background subtraction in video')
    parser.add_argument('video_path', help='Path to video file')
    parser.add_argument('--method', default='mog2', choices=['mog2', 'knn', 'gmg'], help='Background subtraction method')
    parser.add_argument('--output-dir', default='background_subtraction', help='Output directory')
    
    args = parser.parse_args()
    background_subtraction(args.video_path, args.method, args.output_dir)
