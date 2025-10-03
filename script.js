 const filesInput = document.getElementById('files');
    const previewDiv = document.getElementById('preview');
    const toPdfBtn = document.getElementById('toPdfBtn');
    const landscapeCheckbox = document.getElementById('landscape');

    const A4 = { w: 210, h: 297, margin: 10 };
    let imagesData = [];

    filesInput.addEventListener('change', handleFiles);
    toPdfBtn.addEventListener('click', convertToPdf);

    function handleFiles() {
      previewDiv.innerHTML = '';
      imagesData = [];
      const files = Array.from(filesInput.files);
      toPdfBtn.disabled = files.length === 0;

      files.forEach((file) => {
        if (!file.type.startsWith('image/')) return;
        const reader = new FileReader();
        reader.onload = (e) => {
          const dataUrl = e.target.result;
          const img = new Image();
          img.onload = () => {
            imagesData.push({ name: file.name, dataUrl, width: img.width, height: img.height });
            const imgEl = document.createElement('img');
            imgEl.src = dataUrl;
            imgEl.alt = file.name;
            imgEl.className = 'thumb';
            previewDiv.appendChild(imgEl);
          };
          img.src = dataUrl;
        };
        reader.readAsDataURL(file);
      });
    }

    async function convertToPdf() {
      if (imagesData.length === 0) return;
      toPdfBtn.disabled = true;
      toPdfBtn.textContent = 'Preparing...';

      const isLandscape = landscapeCheckbox.checked;
      const pageW = isLandscape ? A4.h : A4.w;
      const pageH = isLandscape ? A4.w : A4.h;
      const usableW = pageW - A4.margin * 2;
      const usableH = pageH - A4.margin * 2;

      const { jsPDF } = window.jspdf;
      const pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation: isLandscape ? 'landscape' : 'portrait' });

      for (let i = 0; i < imagesData.length; i++) {
        const it = imagesData[i];
        await ensureImageLoaded(it.dataUrl);

        const imgRatio = it.width / it.height;
        let drawW = usableW, drawH = usableW / imgRatio;
        if (drawH > usableH) { drawH = usableH; drawW = usableH * imgRatio; }
        const x = (pageW - drawW) / 2;
        const y = (pageH - drawH) / 2;

        const format = it.dataUrl.startsWith('data:image/png') ? 'PNG' : 'JPEG';
        pdf.addImage(it.dataUrl, format, x, y, drawW, drawH);
        if (i < imagesData.length - 1) pdf.addPage();
      }

      const ts = new Date().toISOString().replace(/[:.]/g, '-');
      pdf.save(`images_to_pdf_${ts}.pdf`);

      toPdfBtn.disabled = false;
      toPdfBtn.textContent = 'Convert to PDF';
    }

    function ensureImageLoaded(dataUrl) {
      return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => resolve();
        img.src = dataUrl;
      });
    }