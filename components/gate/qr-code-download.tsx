"use client";

import * as React from "react";
import { QRCodeSVG } from "qrcode.react";
import { Button } from "@/components/ui/button";

interface GateQrCodeProps {
  value: string;
  fileName: string;
}

function safeFileName(value: string) {
  return value.trim().replace(/[^a-z0-9_-]+/gi, "-").replace(/^-+|-+$/g, "").toLowerCase() || "gate";
}

export function GateQrCode({ value, fileName }: GateQrCodeProps) {
  const containerRef = React.useRef<HTMLDivElement>(null);

  const getSvgBlob = React.useCallback(() => {
    const svg = containerRef.current?.querySelector("svg");
    if (!svg) throw new Error("QR Code belum siap diunduh.");

    const clone = svg.cloneNode(true) as SVGSVGElement;
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    clone.setAttribute("width", "1024");
    clone.setAttribute("height", "1024");
    return new Blob([new XMLSerializer().serializeToString(clone)], {
      type: "image/svg+xml;charset=utf-8",
    });
  }, []);

  const download = React.useCallback((blob: Blob, extension: "png" | "svg") => {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${safeFileName(fileName)}-qr.${extension}`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, [fileName]);

  const downloadSvg = React.useCallback(() => {
    try {
      download(getSvgBlob(), "svg");
    } catch (error) {
      window.alert(error instanceof Error ? error.message : "Gagal mengunduh QR Code.");
    }
  }, [download, getSvgBlob]);

  const downloadPng = React.useCallback(() => {
    try {
      const svgBlob = getSvgBlob();
      const imageUrl = URL.createObjectURL(svgBlob);
      const image = new Image();
      image.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = 1024;
        canvas.height = 1024;
        const context = canvas.getContext("2d");
        if (!context) {
          URL.revokeObjectURL(imageUrl);
          window.alert("Browser tidak mendukung pembuatan PNG.");
          return;
        }
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        URL.revokeObjectURL(imageUrl);
        canvas.toBlob(blob => {
          if (blob) download(blob, "png");
          else window.alert("Gagal membuat file PNG.");
        }, "image/png");
      };
      image.onerror = () => {
        URL.revokeObjectURL(imageUrl);
        window.alert("Gagal memproses QR Code.");
      };
      image.src = imageUrl;
    } catch (error) {
      window.alert(error instanceof Error ? error.message : "Gagal mengunduh QR Code.");
    }
  }, [download, getSvgBlob]);

  return (
    <div className="space-y-3">
      <div ref={containerRef} className="flex justify-center rounded-lg bg-white p-4">
        <QRCodeSVG value={value} size={256} level="M" />
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        <Button type="button" size="sm" onClick={downloadPng}>Unduh QR PNG</Button>
        <Button type="button" size="sm" variant="outline" onClick={downloadSvg}>Unduh QR SVG</Button>
      </div>
    </div>
  );
}
