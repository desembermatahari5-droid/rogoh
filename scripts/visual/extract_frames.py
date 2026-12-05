#!/usr/bin/env python3
"""
Extract frames from video at specified intervals.
Usage: python extract_frames.py <video_path> [--interval N] [--max-frames N] [--output-dir DIR] [--format FMT]
"""

import cv2
import os
import argparse
import sys

def extract_frames(video_path, interval=1, max_frames=100, output_dir='frames', format='jpg'):
    """Extract frames from video at regular intervals."""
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
    duration = total_frames / fps if fps > 0 else 0
    
    print(f'Video: {video_path}')
    print(f'FPS: {fps:.2f}, Total frames: {total_frames}, Duration: {duration:.2f}s')
    print(f'Extracting every {interval}s (every {int(fps * interval)} frames), max {max_frames} frames')
    
    frame_interval = int(fps * interval)
    if frame_interval <= 0:
        frame_interval = 1
    
    extracted = []
    frame_count = 0
    saved_count = 0
    
    while saved_count < max_frames:
        ret, frame = cap.read()
        if not ret:
            break
        
        if frame_count % frame_interval == 0:
            timestamp = frame_count / fps
            filename = f'frame_{saved_count:04d}_t{timestamp:.2f}s.{format}'
            filepath = os.path.join(output_dir, filename)
            cv2.imwrite(filepath, frame)
            extracted.append({
                'frame_number': frame_count,
                'timestamp': timestamp,
                'filepath': filepath
            })
            saved_count += 1
            print(f'  Saved: {filename} (t={timestamp:.2f}s)')
        
        frame_count += 1
    
    cap.release()
    print(f'\nExtracted {len(extracted)} frames to {output_dir}/')
    return extracted

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='Extract frames from video')
    parser.add_argument('video_path', help='Path to video file')
    parser.add_argument('--interval', type=float, default=1.0, help='Interval in seconds between frames')
    parser.add_argument('--max-frames', type=int, default=100, help='Maximum number of frames to extract')
    parser.add_argument('--output-dir', default='frames', help='Output directory')
    parser.add_argument('--format', default='jpg', choices=['jpg', 'png', 'bmp'], help='Image format')
    
    args = parser.parse_args()
    extract_frames(args.video_path, args.interval, args.max_frames, args.output_dir, args.format)
