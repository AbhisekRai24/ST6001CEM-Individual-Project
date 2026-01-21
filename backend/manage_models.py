"""
Model Version Management CLI
============================

Utility script to manage, rollback, and inspect model versions.

Usage:
    python manage_models.py list              # List all versions
    python manage_models.py info v1.2         # Show version details
    python manage_models.py rollback v1.1     # Rollback to version
    python manage_models.py compare v1.1 v1.2 # Compare versions
    python manage_models.py current           # Show current version
"""

import sys
import json
import shutil
from pathlib import Path
from datetime import datetime


class ModelManager:
    """Manage model versions."""
    
    def __init__(self, models_dir="models"):
        self.models_dir = Path(models_dir)
        self.metadata_file = self.models_dir / "model_metadata.json"
        self.current_model_path = Path("retention_model.pkl")
    
    def get_metadata(self):
        """Load metadata."""
        if self.metadata_file.exists():
            with open(self.metadata_file, 'r') as f:
                return json.load(f)
        return {"versions": [], "current_version": None}
    
    def save_metadata(self, metadata):
        """Save metadata."""
        with open(self.metadata_file, 'w') as f:
            json.dump(metadata, f, indent=2)
    
    def list_versions(self):
        """List all model versions."""
        metadata = self.get_metadata()
        
        if not metadata["versions"]:
            print("No model versions found.")
            return
        
        print("\n" + "=" * 70)
        print("📋 MODEL VERSION HISTORY")
        print("=" * 70)
        
        # Table header
        print(f"\n{'Version':<10} {'Date':<20} {'Accuracy':<12} {'F1-Score':<12} {'Samples':<10}")
        print("-" * 70)
        
        for v in metadata["versions"]:
            current_marker = "⭐" if v["version"] == metadata["current_version"] else "  "
            date_str = v['timestamp'][:19]
            accuracy = v['metrics'].get('accuracy', 0)
            f1 = v['metrics'].get('f1_score', 0)
            samples = v['training_data_size']
            
            print(f"{current_marker} {v['version']:<8} {date_str:<20} {accuracy:<12.2%} {f1:<12.4f} {samples:<10}")
        
        print("\n⭐ = Current active version")
        print("=" * 70)
    
    def show_version_info(self, version):
        """Show detailed info for a version."""
        metadata = self.get_metadata()
        
        version_data = next((v for v in metadata["versions"] if v["version"] == version), None)
        
        if not version_data:
            print(f"❌ Version {version} not found")
            return
        
        print("\n" + "=" * 60)
        print(f"📊 VERSION {version} DETAILS")
        print("=" * 60)
        
        is_current = version == metadata["current_version"]
        
        print(f"\nStatus: {'⭐ CURRENT ACTIVE VERSION' if is_current else 'Archived'}")
        print(f"Created: {version_data['timestamp']}")
        print(f"Training Samples: {version_data['training_data_size']}")
        print(f"Model File: {version_data['model_file']}")
        
        print("\nPerformance Metrics:")
        metrics = version_data['metrics']
        for metric, value in metrics.items():
            print(f"  {metric.capitalize()}: {value:.4f}")
        
        print("=" * 60)
    
    def rollback_to_version(self, version):
        """Rollback to a specific version."""
        metadata = self.get_metadata()
        
        version_data = next((v for v in metadata["versions"] if v["version"] == version), None)
        
        if not version_data:
            print(f"❌ Version {version} not found")
            return
        
        if version == metadata["current_version"]:
            print(f"ℹ️  Version {version} is already the current version")
            return
        
        # Find model file
        model_file = self.models_dir / version_data['model_file']
        
        if not model_file.exists():
            print(f"❌ Model file not found: {model_file}")
            return
        
        print(f"\n🔄 Rolling back to version {version}...")
        
        # Backup current model
        if self.current_model_path.exists():
            backup_name = f"retention_model_pre_rollback_{datetime.now().strftime('%Y%m%d_%H%M%S')}.pkl"
            backup_path = self.models_dir / backup_name
            shutil.copy2(self.current_model_path, backup_path)
            print(f"✅ Backed up current model to: {backup_path}")
        
        # Copy old version to current
        shutil.copy2(model_file, self.current_model_path)
        
        # Update metadata
        metadata["current_version"] = version
        self.save_metadata(metadata)
        
        print(f"✅ Successfully rolled back to version {version}")
        print(f"\n📋 Performance of {version}:")
        for metric, value in version_data['metrics'].items():
            print(f"  {metric.capitalize()}: {value:.4f}")
        
        print("\n⚠️  IMPORTANT: Restart your backend (python app.py) to load the rolled-back model")
    
    def compare_versions(self, version1, version2):
        """Compare two versions."""
        metadata = self.get_metadata()
        
        v1_data = next((v for v in metadata["versions"] if v["version"] == version1), None)
        v2_data = next((v for v in metadata["versions"] if v["version"] == version2), None)
        
        if not v1_data:
            print(f"❌ Version {version1} not found")
            return
        if not v2_data:
            print(f"❌ Version {version2} not found")
            return
        
        print("\n" + "=" * 70)
        print(f"📊 COMPARING {version1} vs {version2}")
        print("=" * 70)
        
        print(f"\n{version1} created: {v1_data['timestamp'][:19]}")
        print(f"{version2} created: {v2_data['timestamp'][:19]}")
        
        print(f"\n{'Metric':<20} {version1:<15} {version2:<15} {'Difference':<15}")
        print("-" * 70)
        
        metrics1 = v1_data['metrics']
        metrics2 = v2_data['metrics']
        
        for metric in ['accuracy', 'precision', 'recall', 'f1_score', 'auc_roc']:
            val1 = metrics1.get(metric, 0)
            val2 = metrics2.get(metric, 0)
            diff = val2 - val1
            diff_str = f"+{diff:.4f}" if diff >= 0 else f"{diff:.4f}"
            
            print(f"{metric.capitalize():<20} {val1:<15.4f} {val2:<15.4f} {diff_str:<15}")
        
        print("\nTraining Data:")
        print(f"  {version1}: {v1_data['training_data_size']} samples")
        print(f"  {version2}: {v2_data['training_data_size']} samples")
        
        # Winner determination
        acc_diff = metrics2.get('accuracy', 0) - metrics1.get('accuracy', 0)
        print("\n" + "=" * 70)
        if acc_diff > 0.01:
            print(f"🏆 Winner: {version2} (better accuracy by {acc_diff:.2%})")
        elif acc_diff < -0.01:
            print(f"🏆 Winner: {version1} (better accuracy by {-acc_diff:.2%})")
        else:
            print("🤝 Performance is comparable")
        print("=" * 70)
    
    def show_current(self):
        """Show current active version."""
        metadata = self.get_metadata()
        
        if not metadata.get("current_version"):
            print("No current version set")
            return
        
        current = metadata["current_version"]
        print(f"\n⭐ Current active version: {current}")
        self.show_version_info(current)


def main():
    """CLI entry point."""
    
    if len(sys.argv) < 2:
        print(__doc__)
        return
    
    command = sys.argv[1]
    manager = ModelManager()
    
    if command == "list":
        manager.list_versions()
    
    elif command == "info":
        if len(sys.argv) < 3:
            print("Usage: python manage_models.py info <version>")
            return
        version = sys.argv[2]
        manager.show_version_info(version)
    
    elif command == "rollback":
        if len(sys.argv) < 3:
            print("Usage: python manage_models.py rollback <version>")
            return
        version = sys.argv[2]
        manager.rollback_to_version(version)
    
    elif command == "compare":
        if len(sys.argv) < 4:
            print("Usage: python manage_models.py compare <version1> <version2>")
            return
        v1 = sys.argv[2]
        v2 = sys.argv[3]
        manager.compare_versions(v1, v2)
    
    elif command == "current":
        manager.show_current()
    
    else:
        print(f"Unknown command: {command}")
        print(__doc__)


if __name__ == "__main__":
    main()