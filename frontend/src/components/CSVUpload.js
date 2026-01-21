import { useState } from "react";
import { uploadCSV } from "../services/api.js";

function CSVUpload({ onSuccess }) {
  const [file, setFile] = useState(null);
  const [status, setStatus] = useState({ type: "", message: "" });
  const [isUploading, setIsUploading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!file) {
      setStatus({ type: "error", message: "Please choose a CSV file first." });
      return;
    }

    try {
      setIsUploading(true);
      setStatus({ type: "", message: "" });
      const response = await uploadCSV(file);
      const processed = response.processed ?? response.predictions?.length ?? 0;
      setStatus({
        type: "success",
        message: `Uploaded ${processed} members successfully. ML predictions generated!`,
      });
      onSuccess(response.predictions || [], processed);
    } catch (error) {
      const message =
        error?.response?.data?.error || "Upload failed. Please try again.";
      setStatus({ type: "error", message });
    } finally {
      setIsUploading(false);
      setFile(null);
    }
  };

  // ✅ UPDATED: Nepal gym sample CSV template
  const downloadSampleCSV = () => {
    const sampleData = `name,email,age,gender,gymStartDate,membership_type,personal_training_sessions,has_workout_partner,referral_source,week1,week2,week3,week4
Rajesh Shrestha,rajesh.shrestha@gmail.com,19,male,15/11/2024,basic,0,no,social_media,3,2,1,0
Sita Gurung,sita.gurung@gmail.com,28,female,10/09/2024,premium,4,yes,friend,5,5,6,5
Amit Tamang,amit.tamang@gmail.com,22,male,05/12/2024,basic,0,no,walk_in,2,1,0,0
Priya Karki,priya.karki@gmail.com,35,female,20/08/2024,annual,6,yes,existing_member,6,6,5,6
Bikash Rai,bikash.rai@gmail.com,21,male,01/01/2025,basic,1,yes,friend,4,4,3,4
Anjali Thapa,anjali.thapa@gmail.com,26,female,15/10/2024,premium,3,no,online_ad,5,4,4,3
Suresh Magar,suresh.magar@gmail.com,30,male,10/12/2024,basic,0,no,walk_in,3,2,1,1
Kamala Lama,kamala.lama@gmail.com,42,female,25/07/2024,annual,5,yes,existing_member,6,6,6,6`;

    const blob = new Blob([sampleData], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'nepal_gym_sample_data.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="card csv-upload-card">
      {/* Header with ML badge */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
        <h3 style={{ margin: 0 }}>Bulk Upload CSV</h3>
        <span style={{
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          color: 'white',
          padding: '4px 12px',
          borderRadius: '16px',
          fontSize: '12px',
          fontWeight: '600'
        }}>
          🤖 ML Powered
        </span>
      </div>

      {/* ✅ UPDATED: Nepal gym CSV instructions */}
      <div style={{
        background: '#f1f5f9',
        padding: '12px',
        borderRadius: '8px',
        marginBottom: '16px',
        fontSize: '14px'
      }}>
        <p style={{ margin: '0 0 8px 0', fontWeight: '600' }}>📋 Required CSV Columns:</p>
        <ul style={{ margin: '0', paddingLeft: '20px', fontSize: '13px', lineHeight: '1.8' }}>
          <li><strong>Basic Info:</strong> <code>name, email, age, gender, gymStartDate</code></li>
          <li><strong>Attendance:</strong> <code>week1, week2, week3, week4</code> (0-7 days per week)</li>
          <li><strong>Membership:</strong> <code>membership_type</code> (basic/premium/annual)</li>
          <li><strong>Training:</strong> <code>personal_training_sessions</code> (count: 0, 1, 2, 3+)</li>
          <li><strong>Social:</strong> <code>has_workout_partner</code> (yes/no)</li>
          <li><strong>Source:</strong> <code>referral_source</code> (friend/social_media/walk_in/online_ad/existing_member)</li>
        </ul>
        <p style={{ margin: '8px 0 0 0', fontSize: '12px', color: '#6b7280' }}>
          💡 All fields help improve prediction accuracy for Nepal gym context!
        </p>

        {/* Download sample button */}
        <button
          type="button"
          onClick={downloadSampleCSV}
          style={{
            background: '#3b82f6',
            color: 'white',
            border: 'none',
            padding: '8px 16px',
            borderRadius: '6px',
            fontSize: '13px',
            fontWeight: '600',
            cursor: 'pointer',
            marginTop: '12px'
          }}
        >
          📥 Download Nepal Gym Sample CSV
        </button>
      </div>

      <form onSubmit={handleSubmit}>
        <input
          type="file"
          accept=".csv,text/csv"
          onChange={(event) => setFile(event.target.files?.[0] ?? null)}
        />
        <button type="submit" disabled={isUploading}>
          {isUploading ? "Uploading..." : "Upload"}
        </button>
      </form>

      {status.message && (
        <p
          style={{
            color: status.type === "error" ? "#b91c1c" : "#15803d",
            marginTop: "0.75rem",
            fontWeight: "500"
          }}
        >
          {status.type === "success" ? "✅" : "❌"} {status.message}
        </p>
      )}
    </div>
  );
}

export default CSVUpload;