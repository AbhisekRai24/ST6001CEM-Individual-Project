"""
Model Retraining Script with Automatic Versioning
==================================================

This script demonstrates production-ready ML model retraining with:
- Automatic version tracking
- Model backup and rollback capability
- Performance comparison with previous version
- Detailed logging

Usage:
    python retrain_model.py
"""

import os
import shutil
import pickle
import json
import subprocess
from datetime import datetime
from pathlib import Path


class ModelVersionManager:
    """Manages model versions and metadata."""
    
    def __init__(self, models_dir="models"):
        self.models_dir = Path(models_dir)
        self.models_dir.mkdir(exist_ok=True)
        self.metadata_file = self.models_dir / "model_metadata.json"
        self.current_model_path = Path("retention_model.pkl")
        
    def get_metadata(self):
        """Load model metadata from JSON file."""
        if self.metadata_file.exists():
            with open(self.metadata_file, 'r') as f:
                return json.load(f)
        return {"versions": [], "current_version": None}
    
    def save_metadata(self, metadata):
        """Save model metadata to JSON file."""
        with open(self.metadata_file, 'w') as f:
            json.dump(metadata, f, indent=2)
    
    def get_next_version(self):
        """Calculate next version number."""
        metadata = self.get_metadata()
        if not metadata["versions"]:
            return "v1.0"
        
        # Extract version numbers
        versions = [v["version"] for v in metadata["versions"]]
        latest = max([float(v.replace('v', '')) for v in versions])
        next_version = latest + 0.1
        return f"v{next_version:.1f}"
    
    def backup_current_model(self):
        """Backup current model with version number."""
        if not self.current_model_path.exists():
            print("ℹ️  No existing model to backup")
            return None
        
        metadata = self.get_metadata()
        current_version = metadata.get("current_version")
        
        if current_version:
            # Create versioned backup
            timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
            backup_name = f"retention_model_{current_version}_{timestamp}.pkl"
            backup_path = self.models_dir / backup_name
            
            shutil.copy2(self.current_model_path, backup_path)
            print(f"✅ Backed up model {current_version} to: {backup_path}")
            return backup_name
        
        return None
    
    def register_new_version(self, version, metrics, training_data_size):
        """Register new model version in metadata."""
        metadata = self.get_metadata()
        
        version_info = {
            "version": version,
            "timestamp": datetime.now().isoformat(),
            "metrics": metrics,
            "training_data_size": training_data_size,
            "model_file": f"retention_model_{version}.pkl"
        }
        
        metadata["versions"].append(version_info)
        metadata["current_version"] = version
        
        self.save_metadata(metadata)
        print(f"✅ Registered new version: {version}")
    
    def compare_with_previous(self, new_metrics):
        """Compare new model with previous version."""
        metadata = self.get_metadata()
        
        if len(metadata["versions"]) < 1:
            print("\nℹ️  No previous version to compare")
            return
        
        previous = metadata["versions"][-1]
        prev_metrics = previous["metrics"]
        
        print("\n" + "=" * 60)
        print("📊 PERFORMANCE COMPARISON")
        print("=" * 60)
        
        print(f"\nPrevious Version: {previous['version']}")
        print(f"New Version: {self.get_next_version()}")
        print("\n{:<20} {:<15} {:<15} {:<15}".format("Metric", "Previous", "New", "Change"))
        print("-" * 65)
        
        for metric in ['accuracy', 'precision', 'recall', 'f1_score']:
            prev_val = prev_metrics.get(metric, 0)
            new_val = new_metrics.get(metric, 0)
            change = new_val - prev_val
            change_str = f"+{change:.4f}" if change >= 0 else f"{change:.4f}"
            
            print(f"{metric:<20} {prev_val:<15.4f} {new_val:<15.4f} {change_str:<15}")
        
        # Overall assessment
        accuracy_change = new_metrics.get('accuracy', 0) - prev_metrics.get('accuracy', 0)
        print("\n" + "=" * 60)
        if accuracy_change > 0.01:
            print("✅ IMPROVEMENT: New model performs better!")
        elif accuracy_change < -0.01:
            print("⚠️  REGRESSION: New model performs worse. Consider rollback.")
        else:
            print("➡️  SIMILAR: Performance is comparable to previous version.")
        print("=" * 60)
    
    def list_versions(self):
        """Display all available model versions."""
        metadata = self.get_metadata()
        
        if not metadata["versions"]:
            print("No model versions found.")
            return
        
        print("\n" + "=" * 60)
        print("📋 MODEL VERSION HISTORY")
        print("=" * 60)
        
        for v in metadata["versions"]:
            current_marker = "⭐ CURRENT" if v["version"] == metadata["current_version"] else ""
            print(f"\nVersion: {v['version']} {current_marker}")
            print(f"Date: {v['timestamp'][:19]}")
            print(f"Training Samples: {v['training_data_size']}")
            print(f"Accuracy: {v['metrics'].get('accuracy', 0):.2%}")
            print(f"F1-Score: {v['metrics'].get('f1_score', 0):.4f}")
            print("-" * 60)


def load_model_metrics():
    """Load metrics from the trained model."""
    try:
        with open('model_metrics.pkl', 'rb') as f:
            metrics = pickle.load(f)
        return metrics.get('random_forest', {})
    except FileNotFoundError:
        print("⚠️  Warning: model_metrics.pkl not found")
        return {}


def get_training_data_size():
    """Get size of training dataset."""
    try:
        import pandas as pd
        df = pd.read_csv('gym_training_data.csv')
        return len(df)
    except Exception:
        return 0


def main():
    """Main retraining workflow with versioning."""
    
    print("=" * 60)
    print("🔄 MODEL RETRAINING WITH VERSIONING")
    print("=" * 60)
    
    # Initialize version manager
    manager = ModelVersionManager()
    
    # Step 1: Check for training data
    if not os.path.exists('gym_training_data.csv'):
        print("\n❌ Error: gym_training_data.csv not found")
        print("Please ensure training data is available before retraining.")
        return
    
    training_size = get_training_data_size()
    print(f"\n✅ Found training data: {training_size} samples")
    
    # Step 2: Backup current model
    print("\n" + "=" * 60)
    print("📦 BACKING UP CURRENT MODEL")
    print("=" * 60)
    manager.backup_current_model()
    
    # Step 3: Train new model
    print("\n" + "=" * 60)
    print("🚀 TRAINING NEW MODEL")
    print("=" * 60)
    
    result = subprocess.run(['python', 'train_model.py'])
    
    if result.returncode != 0:
        print("\n❌ Training failed. Check errors above.")
        return
    
    # Step 4: Load new model metrics
    print("\n" + "=" * 60)
    print("📊 EVALUATING NEW MODEL")
    print("=" * 60)
    
    new_metrics = load_model_metrics()
    
    if new_metrics:
        print(f"\n✅ New Model Performance:")
        print(f"   Accuracy:  {new_metrics.get('accuracy', 0):.2%}")
        print(f"   Precision: {new_metrics.get('precision', 0):.4f}")
        print(f"   Recall:    {new_metrics.get('recall', 0):.4f}")
        print(f"   F1-Score:  {new_metrics.get('f1_score', 0):.4f}")
    
    # Step 5: Compare with previous version
    manager.compare_with_previous(new_metrics)
    
    # Step 6: Register new version
    print("\n" + "=" * 60)
    print("📝 REGISTERING NEW VERSION")
    print("=" * 60)
    
    next_version = manager.get_next_version()
    manager.register_new_version(
        version=next_version,
        metrics=new_metrics,
        training_data_size=training_size
    )
    
    # Step 7: Create versioned copy
    versioned_path = manager.models_dir / f"retention_model_{next_version}.pkl"
    shutil.copy2('retention_model.pkl', versioned_path)
    print(f"✅ Saved versioned model: {versioned_path}")
    
    # Step 8: Display version history
    manager.list_versions()
    
    # Final instructions
    print("\n" + "=" * 60)
    print("✅ RETRAINING COMPLETE")
    print("=" * 60)
    print("\n📋 Next Steps:")
    print("  1. Review performance comparison above")
    print("  2. Restart backend: python app.py")
    print("  3. Test predictions with new model")
    print(f"  4. Model version {next_version} is now active")
    print("\n💡 Tip: All previous versions are backed up in 'models/' directory")
    print("=" * 60)


if __name__ == "__main__":
    main()