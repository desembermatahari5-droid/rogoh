#!/usr/bin/env python3
"""
PySceneDetect-based scene detection for video processing.
Usage: python detect_scenes.py <video_path> [threshold] [min_scene_len]
"""

import sys
import os
import csv
from scenedetect import detect, ContentDetector, open_video
from scenedetect.scene_manager import SceneManager
from scenedetect.stats_manager import StatsManager
from scenedetect.video_splitter import split_video_ffmpeg

def detect_scenes(video_path, threshold=27.0, min_scene_len=1.0):
    """Detect scenes in a video using PySceneDetect."""
    video = open_video(video_path)
    scene_manager = SceneManager(StatsManager())
    scene_manager.add_detector(ContentDetector(threshold=threshold, min_scene_len=min_scene_len))
    
    scene_manager.detect_scenes(video, show_progress=True)
    scene_list = scene_manager.get_scene_list()
    
    return scene_list

def scenes_to_csv(scene_list, output_csv='scenes.csv'):
    """Export scene list to CSV format."""
    with open(output_csv, 'w', newline='') as f:
        writer = csv.writer(f)
        writer.writerow(['Scene Number', 'Start Time', 'End Time', 'Start Frame', 'End Frame', 'Duration (seconds)'])
        for i, (start, end) in enumerate(scene_list):
            duration = (end - start).get_seconds()
            writer.writerow([
                i + 1,
                start.get_timecode(),
                end.get_timecode(),
                start.get_frames(),
                end.get_frames(),
                f'{duration:.3f}'
            ])
    return output_csv

def save_scene_images(video_path, scene_list, output_dir='scene_images', num_images=3):
    """Save keyframe images for each scene."""
    os.makedirs(output_dir, exist_ok=True)
    video = open_video(video_path)
    
    for i, (start, end) in enumerate(scene_list):
        for j, frame_time in enumerate([start, start + (end - start) / 2, end]):
            if j >= num_images:
                break
            frame = video.read(frame_time)
            if frame is not None:
                import cv2
                cv2.imwrite(f'{output_dir}/scene_{i+1:03d}_frame_{j+1}.jpg', frame)

if __name__ == '__main__':
    if len(sys.argv) < 2:
        print('Usage: python detect_scenes.py <video_path> [threshold] [min_scene_len]')
        sys.exit(1)
    
    video_path = sys.argv[1]
    threshold = float(sys.argv[2]) if len(sys.argv) > 2 else 27.0
    min_scene_len = float(sys.argv[3]) if len(sys.argv) > 3 else 1.0
    
    if not os.path.exists(video_path):
        print(f'Error: Video file not found: {video_path}')
        sys.exit(1)
    
    print(f'Detecting scenes in: {video_path}')
    print(f'Threshold: {threshold}, Min scene length: {min_scene_len}s')
    
    scenes = detect_scenes(video_path, threshold, min_scene_len)
    
    print(f'\nFound {len(scenes)} scenes:')
    for i, (start, end) in enumerate(scenes):
        duration = (end - start).get_seconds()
        print(f'  Scene {i+1}: {start.get_timecode()} -> {end.get_timecode()} ({duration:.2f}s)')
    
    csv_file = scenes_to_csv(scenes)
    print(f'\nScene list saved to: {csv_file}')
    
    save_scene_images(video_path, scenes)
    print(f'Scene images saved to: scene_images/')
