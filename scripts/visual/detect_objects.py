#!/usr/bin/env python3
"""
Detect objects in video using YOLO or other models.
Usage: python detect_objects.py <video_path> [--model MODEL] [--confidence N] [--classes LIST] [--output-dir DIR]
"""

import cv2
import os
import argparse
import sys
import json

def detect_objects(video_path, model="yolov8n", confidence=0.5, classes=None, output_dir="detections"):
    """Detect objects in video frames."""
    if not os.path.exists(video_path):
        print("Error: Video file not found: " + video_path)
        return []
    
    os.makedirs(output_dir, exist_ok=True)
    
    # Try to load YOLO model
    try:
        from ultralytics import YOLO
        yolo_model = YOLO(model)
        use_yolo = True
        print("Loaded YOLO model: " + model)
    except ImportError:
        print("Warning: ultralytics not installed. Using OpenCV DNN with COCO SSD.")
        use_yolo = False
        # Load OpenCV DNN model (MobileNet SSD)
        model_path = "models/mobilenet_ssd/MobileNetSSD_deploy.caffemodel"
        config_path = "models/mobilenet_ssd/MobileNetSSD_deploy.prototxt"
        if os.path.exists(model_path) and os.path.exists(config_path):
            net = cv2.dnn.readNetFromCaffe(config_path, model_path)
        else:
            print("Error: No object detection model available. Install ultralytics or provide model files.")
            return []
    
    # COCO class names
    class_names = ["person", "bicycle", "car", "motorcycle", "airplane", "bus", "train", "truck", "boat",
                   "traffic light", "fire hydrant", "stop sign", "parking meter", "bench", "bird", "cat",
                   "dog", "horse", "sheep", "cow", "elephant", "bear", "zebra", "giraffe", "backpack",
                   "umbrella", "handbag", "tie", "suitcase", "frisbee", "skis", "snowboard", "sports ball",
                   "kite", "baseball bat", "baseball glove", "skateboard", "surfboard", "tennis racket",
                   "bottle", "wine glass", "cup", "fork", "knife", "spoon", "bowl", "banana", "apple",
                   "sandwich", "orange", "broccoli", "carrot", "hot dog", "pizza", "donut", "cake",
                   "chair", "couch", "potted plant", "bed", "dining table", "toilet", "tv", "laptop",
                   "mouse", "remote", "keyboard", "cell phone", "microwave", "oven", "toaster", "sink",
                   "refrigerator", "book", "clock", "vase", "scissors", "teddy bear", "hair drier",
                   "toothbrush"]
    
    cap = cv2.VideoCapture(video_path)
    fps = cap.get(cv2.CAP_PROP_FPS)
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    
    all_detections = []
    frame_count = 0
    saved_count = 0
    
    while True:
        ret, frame = cap.read()
        if not ret:
            break
        
        # Process every 30th frame
        if frame_count % 30 == 0:
            timestamp = frame_count / fps
            
            if use_yolo:
                results = yolo_model(frame, conf=confidence, verbose=False)
                detections = []
                for r in results:
                    for box in r.boxes:
                        cls_id = int(box.cls[0])
                        conf = float(box.conf[0])
                        if classes is None or class_names[cls_id] in classes:
                            x1, y1, x2, y2 = map(int, box.xyxy[0])
                            detections.append({
                                "class": class_names[cls_id],
                                "confidence": conf,
                                "bbox": [x1, y1, x2, y2]
                            })
                            # Draw on frame
                            cv2.rectangle(frame, (x1, y1), (x2, y2), (0, 255, 0), 2)
                            cv2.putText(frame, class_names[cls_id] + " " + str(round(conf, 2)), 
                                       (x1, y1 - 10), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 255, 0), 2)
            else:
                # OpenCV DNN
                blob = cv2.dnn.blobFromImage(frame, 0.007843, (300, 300), 127.5)
                net.setInput(blob)
                detections_raw = net.forward()
                
                detections = []
                h, w = frame.shape[:2]
                for i in range(detections_raw.shape[2]):
                    conf = detections_raw[0, 0, i, 2]
                    if conf > confidence:
                        cls_id = int(detections_raw[0, 0, i, 1])
                        if classes is None or class_names[cls_id] in classes:
                            box = detections_raw[0, 0, i, 3:7] * [w, h, w, h]
                            x1, y1, x2, y2 = map(int, box)
                            detections.append({
                                "class": class_names[cls_id],
                                "confidence": float(conf),
                                "bbox": [x1, y1, x2, y2]
                            })
                            cv2.rectangle(frame, (x1, y1), (x2, y2), (0, 255, 0), 2)
                            cv2.putText(frame, class_names[cls_id] + " " + str(round(conf, 2)), 
                                       (x1, y1 - 10), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 255, 0), 2)
            
            if detections:
                all_detections.append({
                    "frame": frame_count,
                    "timestamp": timestamp,
                    "detections": detections
                })
                
                # Save annotated frame
                cv2.imwrite(os.path.join(output_dir, "frame_" + str(frame_count).zfill(4) + "_t" + str(round(timestamp, 2)) + "s.jpg"), frame)
                saved_count += 1
        
        frame_count += 1
    
    cap.release()
    
    # Save detections JSON
    with open(os.path.join(output_dir, "detections.json"), "w", encoding="utf-8") as f:
        json.dump({
            "video_path": video_path,
            "model": model,
            "confidence": confidence,
            "fps": fps,
            "total_frames": total_frames,
            "frames_processed": frame_count // 30,
            "frames_with_detections": len(all_detections),
            "total_detections": sum(len(d["detections"]) for d in all_detections),
            "detections": all_detections
        }, f, indent=2, ensure_ascii=False)
    
    print("Object detection complete!")
    print("Frames processed: " + str(frame_count // 30))
    print("Frames with detections: " + str(len(all_detections)))
    print("Total detections: " + str(sum(len(d["detections"]) for d in all_detections)))
    print("Annotated frames saved: " + str(saved_count))
    print("Results saved to " + output_dir + "/")
    
    return all_detections

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Detect objects in video")
    parser.add_argument("video_path", help="Path to video file")
    parser.add_argument("--model", default="yolov8n", help="YOLO model (yolov8n, yolov8s, yolov8m, yolov8l, yolov8x)")
    parser.add_argument("--confidence", type=float, default=0.5, help="Confidence threshold")
    parser.add_argument("--classes", nargs="+", help="Filter by class names")
    parser.add_argument("--output-dir", default="detections", help="Output directory")
    
    args = parser.parse_args()
    detect_objects(args.video_path, args.model, args.confidence, args.classes, args.output_dir)