async function downloadRoadmapPdf() {
    const roadmap = document.getElementById('roadmap-view');
    const appendix = document.getElementById('roadmap-implementation-appendix');
    const button = document.getElementById('roadmap-pdf-btn');
    const JsPDF = window.jspdf?.jsPDF;
    if (!roadmap || !appendix || typeof window.html2canvas !== 'function' || typeof JsPDF !== 'function') {
        console.error('Roadmap PDF export requires html2canvas and jsPDF to be loaded.');
        alert('The roadmap PDF export is unavailable because its PDF libraries did not load.');
        return;
    }

    if (button) {
        button.disabled = true;
        button.textContent = 'Generating PDF…';
    }

    try {
        const canvas = await window.html2canvas(roadmap, {
            backgroundColor: '#f4f1ea',
            scale: 2,
            useCORS: true,
            onclone: clonedDocument => {
                const clonedRoadmap = clonedDocument.getElementById('roadmap-view');
                if (!clonedRoadmap) return;
                clonedRoadmap.style.fontFamily = 'Arial, sans-serif';
                clonedRoadmap.style.letterSpacing = 'normal';
                clonedRoadmap.style.textRendering = 'optimizeSpeed';
                clonedRoadmap.querySelectorAll('.roadmap-actions, .roadmap-intro-backdrop, .roadmap-intro-dialog, #roadmap-implementation-appendix').forEach(element => element.remove());
                clonedRoadmap.querySelector('.roadmap-phases')?.style.setProperty('grid-template-columns', 'repeat(3, minmax(0, 1fr))');
                clonedRoadmap.querySelectorAll('*').forEach(element => {
                    element.style.fontFamily = 'Arial, sans-serif';
                    element.style.letterSpacing = 'normal';
                    element.style.textRendering = 'optimizeSpeed';
                });
                clonedRoadmap.querySelectorAll('.roadmap-card-name').forEach(element => {
                    element.style.overflow = 'hidden';
                    element.style.textOverflow = 'ellipsis';
                    element.style.whiteSpace = 'nowrap';
                });
                clonedRoadmap.querySelectorAll('.roadmap-owner input, .roadmap-card-owner input').forEach(input => {
                    const ownerText = clonedDocument.createElement('div');
                    const computedStyle = clonedDocument.defaultView.getComputedStyle(input);
                    [
                        'background-color',
                        'border',
                        'border-radius',
                        'box-sizing',
                        'color',
                        'font-family',
                        'font-size',
                        'font-style',
                        'font-weight',
                        'height',
                        'letter-spacing',
                        'line-height',
                        'padding',
                        'text-align',
                        'width'
                    ].forEach(property => {
                        ownerText.style.setProperty(property, computedStyle.getPropertyValue(property));
                    });
                    ownerText.className = input.className;
                    ownerText.textContent = input.value;
                    ownerText.style.alignItems = 'center';
                    ownerText.style.display = 'flex';
                    ownerText.style.overflow = 'hidden';
                    ownerText.style.textOverflow = 'ellipsis';
                    ownerText.style.whiteSpace = 'nowrap';
                    input.replaceWith(ownerText);
                });
            }
        });

        const pdf = new JsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
        const margin = 8;
        const pageWidth = 297 - margin * 2;
        const pageHeight = 210 - margin * 2;
        const imageRatio = canvas.width / canvas.height;
        let imageWidth = pageWidth;
        let imageHeight = pageWidth / imageRatio;
        if (imageHeight > pageHeight) {
            imageHeight = pageHeight;
            imageWidth = pageHeight * imageRatio;
        }
        pdf.addImage(
            canvas.toDataURL('image/jpeg', 0.92),
            'JPEG',
            margin + (pageWidth - imageWidth) / 2,
            margin + (pageHeight - imageHeight) / 2,
            imageWidth,
            imageHeight,
            undefined,
            'FAST'
        );

        const appendixCanvas = await window.html2canvas(appendix, {
            backgroundColor: '#ffffff',
            scale: 2,
            useCORS: true,
            onclone: clonedDocument => {
                const clonedAppendix = clonedDocument.getElementById('roadmap-implementation-appendix');
                if (!clonedAppendix) return;
                clonedAppendix.style.fontFamily = 'Arial, sans-serif';
                clonedAppendix.style.letterSpacing = 'normal';
                clonedAppendix.style.textRendering = 'optimizeSpeed';
                clonedAppendix.querySelectorAll('*').forEach(element => {
                    element.style.fontFamily = 'Arial, sans-serif';
                    element.style.letterSpacing = 'normal';
                    element.style.textRendering = 'optimizeSpeed';
                });
            }
        });
        const appendixWidth = pageWidth;
        const appendixPixelHeight = Math.floor(appendixCanvas.width * (pageHeight / appendixWidth));
        const appendixRect = appendix.getBoundingClientRect();
        const appendixScale = appendixRect.width > 0
            ? appendixCanvas.width / appendixRect.width
            : 1;
        const metricCardBottoms = [...appendix.querySelectorAll('.roadmap-implementation-card')]
            .map(card => {
                const cardRect = card.getBoundingClientRect();
                return (cardRect.bottom - appendixRect.top) * appendixScale;
            })
            .filter(bottom => bottom > 0)
            .sort((a, b) => a - b);
        let sourceY = 0;
        while (sourceY < appendixCanvas.height) {
            const pageLimit = Math.min(sourceY + appendixPixelHeight, appendixCanvas.height);
            const cardBoundary = metricCardBottoms
                .filter(bottom => bottom > sourceY && bottom <= pageLimit)
                .pop();
            const sliceEnd = cardBoundary || pageLimit;
            const sliceHeight = sliceEnd - sourceY;
            const slice = document.createElement('canvas');
            slice.width = appendixCanvas.width;
            slice.height = sliceHeight;
            slice.getContext('2d').drawImage(
                appendixCanvas,
                0, sourceY, appendixCanvas.width, sliceHeight,
                0, 0, slice.width, slice.height
            );
            pdf.addPage();
            const sliceHeightMm = sliceHeight * appendixWidth / appendixCanvas.width;
            pdf.addImage(
                slice.toDataURL('image/jpeg', 0.94),
                'JPEG',
                margin,
                margin,
                appendixWidth,
                sliceHeightMm,
                undefined,
                'FAST'
            );
            sourceY = sliceEnd;
        }
        pdf.save('90-day-roadmap.pdf');
    } catch (error) {
        console.error('Could not export roadmap PDF:', error);
        alert('The roadmap PDF could not be generated. Please try again.');
    } finally {
        if (button) {
            button.disabled = false;
            button.textContent = '📥 Export Roadmap';
        }
    }
}
