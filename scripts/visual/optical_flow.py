#!/usr/bin/env python3
\"\"\"
Calculate optical flow in video using Farneback or Lucas-Kanade method.
Usage: python optical_flow.py <video_path> [--method METHOD] [--interval N] [--output-dir DIR]
\"\"\"

import cv2
import os
import argparse
import sys
import json
import numpy as np

def optical_flow(video_path, method='farneback', interval=1, output_dir='optical_flow'):
    \"\"\"Calculate optical flow between consecutive frames.\"\"\"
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
    print(f'Method: {method}, Interval: {interval}')
    
    flow_data = []
    frame_count = 0
    prev_gray = None
    
    # For Lucas-Kanade
    if method == 'lucas-kanade':
        feature_params = dict(maxCorners=100, qualityLevel=0.3, minDistance=7, blockSize=7)
        lk_params = dict(winSize=(15, 15), maxLevel=2,
                        criteria=(cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 10, 0.03))
        prev_pts = None
    
    while True:
        ret, frame = cap.read()
        if not ret:
            break
        
        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        
        if frame_count % interval == 0:
            timestamp = frame_count / fps
            
            if prev_gray is not None:
                if method == 'farneback':
                    # Dense optical flow (Farneback)
                    flow = cv2.calcOpticalFlowFarneback(prev_gray, gray, None,
                                                        0.5, 3, 15, 3, 5, 1.2, 0)
                    
                    # Calculate magnitude and angle
                    magnitude, angle = cv2.cartToPolar(flow[..., 0], flow[..., 1])
                    
                    # Statistics
                    mean_magnitude = float(np.mean(magnitude))
                    max_magnitude = float(np.max(magnitude))
                    std_magnitude = float(np.std(magnitude))
                    
                    # Direction histogram
                    hist, _ = np.histogram(angle, bins=8, range=(0, 2*np.pi), weights=magnitude)
                    dominant_direction = int(np.argmax(hist)) * 45  # degrees
                    
                    frame_data = {
                        'frame': frame_count,
                        'timestamp': timestamp,
                        'method': 'farneback',
                        'mean_magnitude': mean_magnitude,
                        'max_magnitude': max_magnitude,
                        'std_magnitude': std_magnitude,
                        'dominant_direction': dominant_direction,
                        'flow_shape': list(flow.shape)
                    }
                    
                    # Visualize flow (HSV representation)
                    hsv = np.zeros((height, width, 3), dtype=np.uint8)
                    hsv[..., 1] = 255
                    hsv[..., 0] = (angle * 180 / np.pi / 2).astype(np.uint8)
                    hsv[..., 2] = cv2.normalize(magnitude, None, 0, 255, cv2.NORM_MINMAX).astype(np.uint8)
                    flow_vis = cv2.cvtColor(hsv, cv2.COLOR_HSV2BGR)
                    
                    # Overlay on original frame
                    overlay = cv2.addWeighted(frame, 0.7, flow_vis, 0.3, 0)
                    cv2.putText(overlay, f'Frame: {frame_count} | Time: {timestamp:.2f}s', (10, 30),
                               cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 255), 2)
                    cv2.putText(overlay, f'Mean Flow: {mean_magnitude:.2f} | Max: {max_magnitude:.2f}', (10, 60),
                               cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 255), 2)
                    cv2.putText(overlay, f'Dominant Dir: {dominant_direction} deg', (10, 90),
                               cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 255), 2)
                    
                    cv2.imwrite(os.path.join(output_dir, f'frame_{frame_count:06d}_flow.jpg'), overlay)
                    # Also save raw flow visualization
                    cv2.imwrite(os.path.join(output_dir, f'frame_{frame_count:06d}_flow_hsv.jpg'), flow_vis)
                    
                elif method == 'lucas-kanade':
                    # Sparse optical flow (Lucas-Kanade)
                    if prev_pts is None:
                        prev_pts = cv2.goodFeaturesToTrack(prev_gray, mask=None, **feature_params)
                    
                    if prev_pts is not None and len(prev_pts) > 0:
                        next_pts, status, err = cv2.calcOpticalFlowPyrLK(prev_gray, gray, prev_pts, None, **lk_params)
                        
                        # Select good points
                        good_new = next_pts[status == 1]
                        good_old = prev_pts[status == 1]
                        
                        if len(good_new) > 0:
                            # Calculate flow vectors
                            flow_vectors = good_new - good_old
                            magnitudes = np.sqrt(np.sum(flow_vectors**2, axis=1))
                            angles = np.arctan2(flow_vectors[:, 1], flow_vectors[:, 0])
                            
                            mean_magnitude = float(np.mean(magnitudes))
                            max_magnitude = float(np.max(magnitudes))
                            
                            frame_data = {
                                'frame': frame_count,
                                'timestamp': timestamp,
                                'method': 'lucas-kanade',
                                'tracked_points': len(good_new),
                                'mean_magnitude': mean_magnitude,
                                'max_magnitude': max_magnitude,
                                'flow_vectors': flow_vectors.tolist()
                            }
                            
                            # Visualize
                            overlay = frame.copy()
                            for i, (new, old) in enumerate(zip(good_new, good_old)):
                                a, b = new.ravel().astype(int)
                                c, d = old.ravel().astype(int)
                                cv2.line(overlay, (a, b), (c, d), (0, 255, 0), 2)
                                cv2.circle(overlay, (a, b), 3, (0, 0, 255), -1)
                            
                            cv2.putText(overlay, f'Frame: {frame_count} | Time: {timestamp:.2f}s', (10, 30),
                                       cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 255), 2)
                            cv2.putText(overlay, f'Tracked: {len(good_new)} | Mean Flow: {mean_magnitude:.2f}', (10, 60),
                                       cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 255), 2)
                            
                            cv2.imwrite(os.path.join(output_dir, f'frame_{frame_count:06d}_flow.jpg'), overlay)
                        else:
                            frame_data = {
                                'frame': frame_count,
                                'timestamp': timestamp,
                                'method': 'lucas-kanade',
                                'tracked_points': 0,
                                'mean_magnitude': 0.0,
                                'max_magnitude': 0.0
                            }
                        
                        # Update previous points
                        prev_pts = good_new.reshape(-1, 1, 2)
                    else:
                        frame_data = {
                            'frame': frame_count,
                            'timestamp': timestamp,
                            'method': 'lucas-kanade',
                            'tracked_points': 0,
                            'mean_magnitude': 0.0,
                            'max_magnitude': 0.0
                        }
                        prev_pts = cv2.goodFeaturesToTrack(gray, mask=None, **feature_params)
                
                flow_data.append(frame_data)
            
            prev_gray = gray.copy()
        
        frame_count += 1
        if frame_count % 100 == 0:
            print(f'  Processed {frame_count}/{total_frames} frames...')
    
    cap.release()
    
    # Save to JSON
    if flow_data:
        magnitudes = [d['mean_magnitude'] for d in flow_data]
        summary = {
            'total_frames_analyzed': len(flow_data),
            'method': method,
            'avg_magnitude': float(np.mean(magnitudes)),
            'max_magnitude': float(np.max(magnitudes)),
            'min_magnitude': float(np.min(magnitudes)),
            'frame_data': flow_data
        }
    else:
        summary = {
            'total_frames_analyzed': 0,
            'method': method,
            'frame_data': []
        }
    
    with open(os.path.join(output_dir, 'optical_flow.json'), 'w') as f:
        json.dump(summary, f, indent=2)
    
    print(f'\nOptical flow complete. Analyzed {len(flow_data)} frame pairs.')
    print(f'Results saved to {output_dir}/')
    return flow_data

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='Calculate optical flow in video')
    parser.add_argument('video_path', help='Path to video file')
    parser.add_argument('--method', default='farneback', choices=['farneback', 'lucas-kanade'], help='Optical flow method')
    parser.add_argument('--interval', type=int, default=1, help='Frame interval for analysis')
    parser.add_argument('--output-dir', default='optical_flow', help='Output directory')
    
    args = parser.parse_args()
    optical_flow(args.video_path, args.method, args.interval, args.output_dir)
