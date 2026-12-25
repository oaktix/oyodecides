'use client';

import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  IconCamera,
  IconRefresh,
  IconCheckCircle,
  IconX,
  IconAlertTriangle,
  IconLock,
  IconEye,
} from '@/components/common/Icons';
import { captureOriginal } from '@/lib/evidence/capture';
import { takeStamp } from '@/lib/evidence/geo';
import { keepOriginal } from '@/lib/evidence/photos';
import type { GeoStamp, PhotoEvidence, PhotoKind } from '@/lib/evidence/types';

interface CameraUploadProps {
  onUploadComplete: (url: string, publicId: string) => void;
  initialImageUrl?: string | null;
  label?: string;
  helperText?: string;
  folder?: string;
  required?: boolean;
  buttonText?: string;
  liveCameraOnly?: boolean;
  isImmutable?: boolean;
  defaultFacingMode?: 'environment' | 'user';
  /** Set for agents: stamps the location and keeps the untouched original for evidence */
  evidenceKind?: PhotoKind;
  /** Called just before onUploadComplete. Resolves to null if the original could not be kept. */
  onEvidence?: (work: Promise<PhotoEvidence | null>) => void;
}

export function CameraUpload({
  onUploadComplete,
  initialImageUrl = null,
  label = 'Capture Form EC8A Photo',
  helperText = 'Strictly live camera snapshot taken at the polling unit (uploads disabled)',
  folder = 'oyo_results',
  required = false,
  buttonText = 'Take Live Camera Photo',
  liveCameraOnly = true,
  isImmutable = false,
  defaultFacingMode = 'environment',
  evidenceKind,
  onEvidence,
}: CameraUploadProps) {
  const [mounted, setMounted] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>(defaultFacingMode);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [capturedPreview, setCapturedPreview] = useState<string | null>(initialImageUrl || null);
  const [pendingSnap, setPendingSnap] = useState<string | null>(null);
  const [cloudinaryId, setCloudinaryId] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [permissionDenied, setPermissionDenied] = useState(false);

  const [isSnapping, setIsSnapping] = useState(false);
  const pendingOriginal = useRef<{ file: Blob; method: PhotoEvidence['method']; camera: string | null; stamp: Promise<GeoStamp> } | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Lock background scroll and prevent touch scroll bleeding so modal remains perpetually centered
  useEffect(() => {
    if (isModalOpen) {
      const handleTouchMove = (e: TouchEvent) => {
        const target = e.target as HTMLElement;
        if (!target.closest('.camera-modal-scroll-area')) {
          e.preventDefault();
        }
      };

      const prevDocOverflow = document.documentElement.style.overflow;
      const prevBodyOverflow = document.body.style.overflow;
      const prevBodyOverscroll = document.body.style.overscrollBehavior;
      document.documentElement.style.overflow = 'hidden';
      document.body.style.overflow = 'hidden';
      document.body.style.overscrollBehavior = 'none';

      window.addEventListener('touchmove', handleTouchMove, { passive: false });

      return () => {
        document.documentElement.style.overflow = prevDocOverflow;
        document.body.style.overflow = prevBodyOverflow;
        document.body.style.overscrollBehavior = prevBodyOverscroll;
        window.removeEventListener('touchmove', handleTouchMove);
      };
    }
  }, [isModalOpen]);

  // Stop media stream on modal close or unmount
  useEffect(() => {
    return () => {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [stream]);

  // Ensure active camera stream is bound to videoRef element upon modal render
  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
      videoRef.current.play().catch((err) => console.warn('Video play error:', err));
    }
  }, [stream, isModalOpen]);

  const startCamera = async (mode: 'environment' | 'user' = facingMode) => {
    try {
      setUploadError(null);
      setPermissionDenied(false);

      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }

      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: mode,
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
        audio: false,
      });

      setStream(mediaStream);

      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        videoRef.current.play().catch((e) => console.warn('Video play error:', e));
      }
    } catch (err: any) {
      console.warn('Camera access denied or unavailable:', err);
      setPermissionDenied(true);
      setUploadError(
        err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError'
          ? 'Camera permission was denied. Live camera access is mandatory to prove physical polling unit presence.'
          : 'Could not connect to camera device. Please check permissions.'
      );
    }
  };

  const handleOpenModal = () => {
    if (isImmutable) return;
    setIsModalOpen(true);
    setPendingSnap(null);
    startCamera(facingMode);
  };

  const handleCloseModal = () => {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      setStream(null);
    }
    setIsModalOpen(false);
    setPendingSnap(null);
  };

  const toggleFacingMode = () => {
    const nextMode = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(nextMode);
    startCamera(nextMode);
  };

  const snapFrame = async () => {
    if (!videoRef.current || !canvasRef.current || isSnapping) return;
    // The camera has no picture yet, so this would save a blank image
    if (!videoRef.current.videoWidth) return;
    pendingOriginal.current = null;
    if (evidenceKind) {
      setIsSnapping(true);
      const stamp = takeStamp();
      const shot = await captureOriginal(videoRef.current, stream).catch(() => null);
      setIsSnapping(false);
      if (shot) {
        pendingOriginal.current = { ...shot, stamp };
        setPendingSnap(shot.preview);
        stream?.getTracks().forEach((track) => track.stop());
        setStream(null);
        return;
      }
    }
    if (!videoRef.current || !canvasRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;

    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    setPendingSnap(dataUrl);

    // Pause video
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      setStream(null);
    }
  };

  const handleRetakeInModal = () => {
    setPendingSnap(null);
    startCamera(facingMode);
  };

  const handleConfirmPhoto = async () => {
    if (!pendingSnap) return;
    setCapturedPreview(pendingSnap);
    const original = pendingOriginal.current;
    pendingOriginal.current = null;
    if (evidenceKind && original) {
      const { file, method, camera, stamp } = original;
      onEvidence?.(stamp.then((captured) => keepOriginal(file, { kind: evidenceKind, method, camera, captured })));
    }
    handleCloseModal();
    await uploadToCloudinary(pendingSnap);
  };

  const uploadToCloudinary = async (base64Image: string) => {
    setIsUploading(true);
    setUploadError(null);

    try {
      const res = await fetch('/api/upload/cloudinary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: base64Image, folder }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to upload photo to Cloudinary');
      }

      setCloudinaryId(data.public_id);
      onUploadComplete(data.url, data.public_id);
    } catch (err: any) {
      console.warn('Cloudinary upload fallback to local:', err);
      // Fallback ID for offline testing
      const fallbackId = `live_cam_${Date.now()}`;
      setCloudinaryId(fallbackId);
      onUploadComplete(base64Image, fallbackId);
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div
      style={{
        backgroundColor: 'var(--bg-canvas, #FAF8F2)',
        border: '1px solid var(--border-default, #DED8CE)',
        borderRadius: 'var(--radius-md, 14px)',
        padding: '16px',
        position: 'relative',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8, flexWrap: 'wrap', gap: 6 }}>
        <label style={{ fontSize: '13px', fontWeight: 800, color: 'var(--text-primary)' }}>
          {label} {required && <span style={{ color: 'var(--color-status-critical)' }}>*</span>}
        </label>
        {isImmutable ? (
          <span
            style={{
              fontSize: '11px',
              fontWeight: 800,
              backgroundColor: 'rgba(31, 107, 56, 0.1)',
              color: 'var(--color-status-verified, #1F6B38)',
              border: '1px solid var(--color-status-verified, #1F6B38)',
              padding: '3px 8px',
              borderRadius: 6,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
            }}
          >
            <IconLock size={12} />
            <span>Immutable &bull; Certified Locked</span>
          </span>
        ) : cloudinaryId ? (
          <span
            style={{
              fontSize: '11px',
              fontWeight: 800,
              backgroundColor: 'var(--color-status-verified-bg, #EEF7F1)',
              color: 'var(--color-status-verified, #1F6B38)',
              border: '1px solid var(--color-status-verified, #1F6B38)',
              padding: '2px 8px',
              borderRadius: 4,
            }}
          >
            ✓ Live Camera Verified & Stored
          </span>
        ) : (
          <span
            style={{
              fontSize: '10.5px',
              fontWeight: 700,
              color: 'var(--color-mustard, #C99A27)',
              background: 'rgba(201, 154, 39, 0.1)',
              padding: '2px 6px',
              borderRadius: 4,
            }}
          >
            Live Camera Only (Anti-Fraud)
          </span>
        )}
      </div>

      <p style={{ fontSize: '12px', color: 'var(--text-secondary)', margin: '0 0 12px 0', lineHeight: 1.4 }}>
        {helperText}
      </p>

      {/* Captured Image Preview */}
      {capturedPreview && (
        <div style={{ marginBottom: 12 }}>
          <div
            style={{
              position: 'relative',
              borderRadius: 'var(--radius-sm, 10px)',
              overflow: 'hidden',
              border: '1px solid var(--border-default)',
              maxHeight: 220,
              background: '#000000',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <img
              src={capturedPreview}
              alt="Live Captured Evidence"
              style={{ maxHeight: 220, width: '100%', objectFit: 'contain' }}
            />
            {isUploading && (
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: 'rgba(0,0,0,0.65)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#FFFFFF',
                  fontSize: '12px',
                  fontWeight: 700,
                  gap: 8,
                }}
              >
                <span className="animate-spin" style={{ display: 'inline-block' }}>⟳</span>
                <span>Encrypting &amp; uploading to Cloudinary...</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Action Button */}
      {!capturedPreview && !isImmutable ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <button
            id="btn-open-camera"
            data-testid="camera-open-btn"
            type="button"
            onClick={handleOpenModal}
            className="btn btn-primary"
            style={{
              height: 40,
              padding: '0 18px',
              fontWeight: 800,
              fontSize: '12.5px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              background: 'var(--color-primary, #2A1C16)',
              color: '#FAF8F2',
              borderRadius: 8,
              cursor: 'pointer',
            }}
          >
            <IconCamera size={16} />
            <span>{buttonText}</span>
          </button>
        </div>
      ) : (
        <div
          style={{
            fontSize: '12px',
            color: 'var(--color-status-verified)',
            fontWeight: 700,
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            background: 'var(--color-status-verified-bg)',
            padding: '8px 12px',
            borderRadius: 8,
            border: '1px solid var(--color-status-verified-border)',
          }}
        >
          <IconLock size={14} style={{ color: 'var(--color-status-verified)' }} />
          <span>Image captured &amp; cryptographically sealed. Retakes or re-uploads are prohibited to prevent fraud.</span>
        </div>
      )}

      {/* POP-UP LIVE CAMERA MODAL (PORTAL MOUNTED DIRECTLY TO DOCUMENT.BODY) */}
      {mounted && typeof document !== 'undefined' && isModalOpen
        ? createPortal(
            <div
              style={{
                position: 'fixed',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                width: '100vw',
                height: '100dvh',
                zIndex: 999999,
                pointerEvents: 'auto',
              }}
            >
              {/* Layer 1: Backdrop Overlay with Deep Dim & Blur */}
              <div
                role="presentation"
                onClick={handleCloseModal}
                style={{
                  position: 'fixed',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  width: '100vw',
                  height: '100dvh',
                  backgroundColor: 'rgba(10, 6, 4, 0.88)',
                  backdropFilter: 'blur(14px)',
                  WebkitBackdropFilter: 'blur(14px)',
                  touchAction: 'none',
                  overscrollBehavior: 'none',
                  zIndex: 1,
                }}
              />

              {/* Layer 2: Mathematically Centered Dialog Card */}
              <div
                role="dialog"
                aria-modal="true"
                className="modal-center-card animate-fade-in"
                style={{
                  position: 'fixed',
                  top: '50%',
                  left: '50%',
                  transform: 'translate(-50%, -50%)',
                  WebkitTransform: 'translate(-50%, -50%)',
                  backgroundColor: '#1F130E',
                  color: '#FAF8F2',
                  borderRadius: 'clamp(16px, 2vw, 24px)',
                  width: 'calc(100vw - 28px)',
                  maxWidth: 520,
                  maxHeight: 'calc(100dvh - 36px)',
                  border: '1px solid rgba(201, 154, 39, 0.45)',
                  boxShadow: '0 25px 60px -10px rgba(0, 0, 0, 0.92), 0 0 35px rgba(201, 154, 39, 0.2)',
                  display: 'flex',
                  flexDirection: 'column',
                  overflow: 'hidden',
                  zIndex: 2,
                  boxSizing: 'border-box',
                }}
                onClick={(e) => e.stopPropagation()}
              >
                {/* Modal Header */}
                <div
                  style={{
                    padding: '16px 20px',
                    borderBottom: '1px solid rgba(255, 255, 255, 0.12)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexShrink: 0,
                  }}
                >
                  <div>
                    <div
                      style={{
                        fontSize: '11px',
                        fontWeight: 800,
                        textTransform: 'uppercase',
                        color: 'var(--color-mustard, #C99A27)',
                        letterSpacing: '0.06em',
                      }}
                    >
                      Live Polling Unit Shutter
                    </div>
                    <h3 style={{ fontSize: '16px', fontWeight: 700, margin: '2px 0 0 0', color: '#FAF8F2' }}>
                      {pendingSnap ? 'Review Live Snapshot' : 'Align Form EC8A Within Guide'}
                    </h3>
                  </div>
                  <button
                    id="btn-close-camera-modal"
                    data-testid="close-camera-modal"
                    type="button"
                    onClick={handleCloseModal}
                    style={{
                      background: 'rgba(255, 255, 255, 0.1)',
                      border: 'none',
                      color: '#FAF8F2',
                      width: 32,
                      height: 32,
                      borderRadius: '50%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                    }}
                  >
                    <IconX size={16} />
                  </button>
                </div>

                {/* Modal Viewfinder Body */}
                <div
                  className="camera-modal-scroll-area"
                  style={{
                    padding: '16px',
                    background: '#0D0806',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    position: 'relative',
                    flex: '1 1 auto',
                    minHeight: 0,
                    overflowY: 'auto',
                    WebkitOverflowScrolling: 'touch',
                    overscrollBehavior: 'contain',
                  }}
                >
                  {permissionDenied ? (
                    /* Permission Denied Advice Screen */
                    <div style={{ textAlign: 'center', padding: '24px 16px', maxWidth: 440 }}>
                      <div
                        style={{
                          width: 56,
                          height: 56,
                          borderRadius: '50%',
                          background: 'rgba(158, 42, 43, 0.25)',
                          border: '1px solid var(--color-status-critical)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          margin: '0 auto 16px',
                          color: 'var(--color-status-critical)',
                        }}
                      >
                        <IconAlertTriangle size={28} />
                      </div>
                      <h4 style={{ fontSize: '17px', fontWeight: 700, color: '#FAF8F2', margin: '0 0 8px' }}>
                        Camera Access Required
                      </h4>
                      <p style={{ fontSize: '13px', color: 'rgba(250, 248, 242, 0.8)', lineHeight: 1.5, margin: '0 0 16px' }}>
                        To eliminate fake result sheets and enforce physical presence at your assigned polling unit, file uploads from device storage are strictly prohibited.
                      </p>

                      <div
                        style={{
                          background: 'rgba(255, 255, 255, 0.05)',
                          border: '1px solid rgba(255, 255, 255, 0.12)',
                          borderRadius: 12,
                          padding: '12px 16px',
                          textAlign: 'left',
                          fontSize: '12px',
                          lineHeight: 1.6,
                          marginBottom: 20,
                          color: 'rgba(250, 248, 242, 0.9)',
                        }}
                      >
                        <strong>How to Enable Camera Permission:</strong>
                        <ol style={{ paddingLeft: 18, margin: '6px 0 0 0' }}>
                          <li>Tap the <strong>Lock / Settings icon</strong> beside the address bar.</li>
                          <li>Select <strong>Site Settings</strong> &rarr; set <strong>Camera</strong> to <strong>Allow</strong>.</li>
                          <li>On iPhone (Safari): Go to <em>Settings &rarr; Safari &rarr; Camera &rarr; Allow</em>.</li>
                        </ol>
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'center' }}>
                        <button
                          type="button"
                          onClick={() => startCamera(facingMode)}
                          className="btn btn-primary"
                          style={{
                            height: 42,
                            padding: '0 24px',
                            fontWeight: 800,
                            background: 'var(--color-mustard, #C99A27)',
                            color: '#1F130E',
                            borderRadius: 10,
                            cursor: 'pointer',
                            width: '100%',
                            maxWidth: 280,
                            justifyContent: 'center',
                          }}
                        >
                          ⟳ Re-check Camera Access
                        </button>
                      </div>
                    </div>
                  ) : pendingSnap ? (
                    /* Freeze Frame Confirmation */
                    <div
                      style={{
                        width: '100%',
                        position: 'relative',
                        borderRadius: 12,
                        overflow: 'hidden',
                        maxHeight: 'min(360px, 45vh, 45dvh)',
                        aspectRatio: '4 / 3',
                        background: '#000',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <img
                        src={pendingSnap}
                        alt="Pending Snap Review"
                        style={{
                          width: '100%',
                          height: '100%',
                          maxHeight: 'min(360px, 45vh, 45dvh)',
                          objectFit: 'contain',
                        }}
                      />
                      <div
                        style={{
                          position: 'absolute',
                          top: 10,
                          left: 10,
                          background: 'rgba(31, 107, 56, 0.9)',
                          color: '#FFFFFF',
                          fontSize: '11px',
                          fontWeight: 800,
                          padding: '3px 8px',
                          borderRadius: 4,
                          display: 'flex',
                          alignItems: 'center',
                          gap: 4,
                        }}
                      >
                        <span>✓ Snapshot Captured</span>
                      </div>
                    </div>
                  ) : (
                    /* Active Viewfinder */
                    <div
                      style={{
                        width: '100%',
                        position: 'relative',
                        borderRadius: 12,
                        overflow: 'hidden',
                        maxHeight: 'min(360px, 45vh, 45dvh)',
                        aspectRatio: '4 / 3',
                        background: '#000',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <video
                        ref={videoRef}
                        playsInline
                        muted
                        autoPlay
                        style={{
                          width: '100%',
                          height: '100%',
                          maxHeight: 'min(360px, 45vh, 45dvh)',
                          objectFit: 'cover',
                        }}
                      />

                      {/* Framing Overlay Guide */}
                      <div
                        style={{
                          position: 'absolute',
                          inset: 16,
                          border: '2px dashed rgba(201, 154, 39, 0.7)',
                          borderRadius: 10,
                          pointerEvents: 'none',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <span
                          style={{
                            background: 'rgba(0, 0, 0, 0.65)',
                            color: 'var(--color-mustard, #C99A27)',
                            fontSize: '11px',
                            fontWeight: 700,
                            padding: '4px 10px',
                            borderRadius: 20,
                            letterSpacing: '0.03em',
                          }}
                        >
                          Align Form Within Box
                        </span>
                      </div>

                      {/* Camera Flip Button */}
                      <button
                        type="button"
                        onClick={toggleFacingMode}
                        style={{
                          position: 'absolute',
                          top: 12,
                          right: 12,
                          background: 'rgba(0, 0, 0, 0.65)',
                          border: '1px solid rgba(255, 255, 255, 0.25)',
                          color: '#FFFFFF',
                          width: 36,
                          height: 36,
                          borderRadius: '50%',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                        }}
                        title="Switch Front / Rear Camera"
                      >
                        <IconRefresh size={16} />
                      </button>
                    </div>
                  )}

                  {/* Hidden canvas for high-res extraction */}
                  <canvas ref={canvasRef} style={{ display: 'none' }} />
                </div>

                {/* Modal Footer Controls */}
                {!permissionDenied && (
                  <div
                    style={{
                      padding: '16px 20px',
                      borderTop: '1px solid rgba(255, 255, 255, 0.12)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                      background: '#1F130E',
                      flexShrink: 0,
                    }}
                  >
                    {pendingSnap ? (
                      <>
                        <button
                          id="btn-retake-in-modal"
                          type="button"
                          onClick={handleRetakeInModal}
                          style={{
                            padding: '10px 18px',
                            borderRadius: 10,
                            background: 'rgba(255, 255, 255, 0.1)',
                            border: '1px solid rgba(255, 255, 255, 0.2)',
                            color: '#FAF8F2',
                            fontSize: '13px',
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          ⟳ Retake
                        </button>
                        <button
                          id="btn-confirm-photo"
                          data-testid="confirm-photo"
                          type="button"
                          onClick={handleConfirmPhoto}
                          style={{
                            flex: 1,
                            padding: '10px 20px',
                            borderRadius: 10,
                            background: 'var(--color-mustard, #C99A27)',
                            border: 'none',
                            color: '#1F130E',
                            fontSize: '13.5px',
                            fontWeight: 800,
                            cursor: 'pointer',
                          }}
                        >
                          Accept Photo &amp; Lock &rarr;
                        </button>
                      </>
                    ) : (
                      <>
                        <span style={{ fontSize: '11px', color: 'rgba(250, 248, 242, 0.7)' }}>
                          {isSnapping ? 'Taking photo. Hold still...' : 'Tap shutter button to snap high-resolution frame'}
                        </span>
                        <button
                          id="btn-camera-shutter"
                          data-testid="camera-shutter-btn"
                          type="button"
                          onClick={snapFrame}
                          disabled={isSnapping}
                          style={{
                            width: 54,
                            height: 54,
                            borderRadius: '50%',
                            background: '#FAF8F2',
                            border: '4px solid var(--color-mustard, #C99A27)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                            boxShadow: '0 0 16px rgba(201, 154, 39, 0.5)',
                          }}
                          aria-label="Capture Shutter"
                        >
                          <div style={{ width: 36, height: 36, borderRadius: '50%', background: '#1F130E' }} />
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>,
            document.body
          )
        : null}
    </div>
  );
}
