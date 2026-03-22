"""
ResumeForge LaTeX Compilation Service
Accepts LaTeX source, compiles with Tectonic, returns PDF bytes.
"""
import os
import subprocess
import tempfile
import shutil
from flask import Flask, request, jsonify, send_file
import io

app = Flask(__name__)

# Optional service secret for auth
SERVICE_SECRET = os.environ.get("LATEX_SERVICE_SECRET")


def verify_auth(req):
    if not SERVICE_SECRET:
        return True
    auth = req.headers.get("Authorization", "")
    return auth == f"Bearer {SERVICE_SECRET}"


@app.route("/health", methods=["GET"])
def health():
    return jsonify({"status": "ok", "service": "resumeforge-latex"})


@app.route("/compile", methods=["POST"])
def compile_latex():
    if not verify_auth(request):
        return jsonify({"error": "Unauthorized"}), 401

    data = request.get_json(force=True)
    tex_source = data.get("tex")

    if not tex_source:
        return jsonify({"error": "tex field is required"}), 400

    # Validate: reject obviously malicious content
    forbidden = ["\\write18", "\\immediate\\write", "\\input{/", "\\include{/"]
    for f in forbidden:
        if f in tex_source:
            return jsonify({"error": "Forbidden LaTeX command detected"}), 400

    # Compile in a temp directory
    tmpdir = tempfile.mkdtemp()
    try:
        tex_path = os.path.join(tmpdir, "resume.tex")
        pdf_path = os.path.join(tmpdir, "resume.pdf")

        with open(tex_path, "w", encoding="utf-8") as f:
            f.write(tex_source)

        result = subprocess.run(
            ["tectonic", "-X", "compile", tex_path, "--outdir", tmpdir],
            capture_output=True,
            text=True,
            timeout=30,
            cwd=tmpdir,
        )

        if result.returncode != 0 or not os.path.exists(pdf_path):
            # Try fallback: basic tectonic command
            result2 = subprocess.run(
                ["tectonic", tex_path],
                capture_output=True,
                text=True,
                timeout=30,
                cwd=tmpdir,
            )
            if result2.returncode != 0 or not os.path.exists(pdf_path):
                error_msg = result.stderr or result2.stderr or "Compilation failed"
                return jsonify({
                    "error": "LaTeX compilation failed",
                    "details": error_msg[-1000:],  # Last 1000 chars of error
                }), 500

        with open(pdf_path, "rb") as f:
            pdf_bytes = f.read()

        return send_file(
            io.BytesIO(pdf_bytes),
            mimetype="application/pdf",
            as_attachment=False,
            download_name="resume.pdf",
        )

    except subprocess.TimeoutExpired:
        return jsonify({"error": "Compilation timed out (30s limit)"}), 504
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    finally:
        shutil.rmtree(tmpdir, ignore_errors=True)


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=8080, debug=False)
