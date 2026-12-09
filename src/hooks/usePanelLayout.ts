import { useState, useCallback, useEffect, useRef } from 'react';

/**
 * Custom hook to manage the resizable sidebar and bottom panel layout.
 * Handles mouse events for resizing and triggers Cesium resize when dimensions change.
 * 
 * @param viewer The Cesium Viewer instance
 * @returns State and event handlers for the panel layout
 */
export function usePanelLayout(viewer: any) {
  const [treeWidth, setTreeWidth] = useState<number>(300);
  const [telemetryHeight, setTelemetryHeight] = useState<number>(200);
  const [isResizingTree, setIsResizingTree] = useState<boolean>(false);
  const [isResizingTelemetry, setIsResizingTelemetry] = useState<boolean>(false);

  const appRef = useRef<HTMLDivElement>(null);

  // Trigger Cesium resize when dimensions change
  useEffect(() => {
    if (viewer && !viewer.isDestroyed()) {
      viewer.resize();
    }
  }, [viewer, treeWidth, telemetryHeight]);

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (isResizingTree) {
      // Limit sidebar width between 180px and 600px
      setTreeWidth(Math.min(Math.max(e.clientX, 180), 600));
    }
    if (isResizingTelemetry && appRef.current) {
      const appBounds = appRef.current.getBoundingClientRect();
      // Increase maximum drag-resize height limit to 80% of window height
      const maxHeight = window.innerHeight * 0.8;
      setTelemetryHeight(Math.min(Math.max(appBounds.bottom - e.clientY, 60), maxHeight));
    }
  }, [isResizingTree, isResizingTelemetry]);

  const handleMouseUp = useCallback(() => {
    setIsResizingTree(false);
    setIsResizingTelemetry(false);
  }, []);

  useEffect(() => {
    if (isResizingTree || isResizingTelemetry) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    } else {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizingTree, isResizingTelemetry, handleMouseMove, handleMouseUp]);

  return {
    treeWidth,
    telemetryHeight,
    setTelemetryHeight,
    isResizingTree,
    isResizingTelemetry,
    setIsResizingTree,
    setIsResizingTelemetry,
    appRef
  };
}
