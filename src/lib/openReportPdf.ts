import { downloadBlob } from "./downloadBlob";

type Viewer = Pick<Window, "opener" | "closed" | "document" | "location" | "close">;
interface PdfOpenPorts {
  hasViewer: boolean;
  reserve: () => Viewer | null;
  download: typeof downloadBlob;
  createUrl: (blob: Blob) => string;
  revokeUrl: (url: string) => void;
  watchClosed: (viewer: Viewer, cleanup: () => void) => void;
}

function browserPorts(): PdfOpenPorts {
  return {
    hasViewer: navigator.pdfViewerEnabled === true,
    reserve: () => window.open("", "_blank"),
    download: downloadBlob,
    createUrl: blob => URL.createObjectURL(blob),
    revokeUrl: url => URL.revokeObjectURL(url),
    watchClosed: (viewer, cleanup) => {
      const timer = window.setInterval(() => {
        if (viewer.closed) { window.clearInterval(timer); cleanup(); }
      }, 1000);
    },
  };
}

/** Reserve a visible tab during the native click; never print the report HTML. */
export async function openReportPdf(build: () => Promise<Blob>, filename: string, ports = browserPorts()): Promise<"opened" | "downloaded"> {
  let viewer: Viewer | null = null;
  if (ports.hasViewer) {
    viewer = ports.reserve();
    if (viewer) {
      viewer.opener = null;
      viewer.document.title = "Uw DIMAC-PDF wordt opgemaakt";
      if (viewer.document.body) viewer.document.body.textContent = "Uw PDF wordt opgemaakt…";
    }
  }
  try {
    const blob = await build();
    if (!viewer || viewer.closed) {
      ports.download(blob, filename);
      return "downloaded";
    }
    const url = ports.createUrl(blob);
    try {
      viewer.location.replace(url);
    } catch {
      ports.revokeUrl(url);
      viewer.close();
      ports.download(blob, filename);
      return "downloaded";
    }
    // A timer-based early revoke can break a still-open PDF viewer or its print action.
    // `closed` remains readable after PDF navigation; retain the URL until that tab closes.
    ports.watchClosed(viewer, () => ports.revokeUrl(url));
    return "opened";
  } catch (error) {
    viewer?.close();
    throw error;
  }
}