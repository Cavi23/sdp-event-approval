import React, { useRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';

const ReceiptModal = ({ isOpen, onClose, event }) => {
    if (!isOpen || !event) return null;

    const receiptRef = useRef();

    const handlePrint = () => {
        const printContent = receiptRef.current;
        const WinPrint = window.open('', '', 'width=900,height=650');
        WinPrint.document.write('<html><head><title>UOK IM Event Receipt</title>');
        WinPrint.document.write('<style>');
        WinPrint.document.write(`
            body { font-family: "Segoe UI", Tahoma, sans-serif; padding: 40px; color: #333; }
            .receipt-card { border: 2px solid #4f8cff; border-radius: 15px; padding: 40px; position: relative; }
            .header { text-align: center; border-bottom: 2px solid #eee; margin-bottom: 30px; padding-bottom: 20px; }
            .header h1 { color: #4f8cff; margin: 0; font-size: 24px; }
            .status-badge { position: absolute; top: 20px; right: 20px; background: #2ecc71; color: white; padding: 5px 15px; border-radius: 50px; font-weight: bold; }
            .detail-row { display: flex; margin-bottom: 15px; font-size: 1.1rem; }
            .label { font-weight: bold; width: 140px; color: #666; }
            .ref-id { background: #f8f9fa; padding: 10px; border-radius: 8px; font-family: monospace; font-size: 1.2rem; }
            .qr-container { display: flex; justify-content: space-between; align-items: flex-end; margin-top: 40px; }
            .stamp { border: 3px solid #ff7675; color: #ff7675; display: inline-block; padding: 5px 15px; transform: rotate(-10deg); font-weight: 800; text-transform: uppercase; }
            @media print { .no-print { display: none; } }
        `);
        WinPrint.document.write('</style></head><body>');
        WinPrint.document.write(printContent.innerHTML);
        WinPrint.document.write('</body></html>');
        WinPrint.document.close();
        WinPrint.focus();
        WinPrint.print();
        WinPrint.close();
    };

    const refId = `UOK-IM-${event.id}-${new Date(event.event_date).getFullYear()}`;

    return (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", backdropFilter: "blur(5px)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 3000 }}>
            <div className="no-print" style={{ background: "white", padding: "30px", borderRadius: "20px", maxWidth: "600px", width: "95%", maxHeight: "90vh", overflowY: "auto", boxShadow: "0 20px 50px rgba(0,0,0,0.3)" }}>
               
                <div ref={receiptRef}>
                    <div className="receipt-card" style={{ border: "2px solid #4f8cff", borderRadius: "15px", padding: "30px", position: "relative" }}>
                        <span className="status-badge" style={{ position: "absolute", top: "15px", right: "15px", background: "#2ecc71", color: "white", padding: "5px 12px", borderRadius: "50px", fontSize: "12px", fontWeight: "bold" }}>APPROVED</span>
                        
                        <div className="header" style={{ textAlign: "center", borderBottom: "2px solid #eee", paddingBottom: "15px", marginBottom: "25px" }}>
                            <div>
                                <h1 style={{ color: "#4f8cff", fontSize: "22px", margin: 0, fontWeight: "800" }}>UNIVERSITY OF KELANIYA</h1>
                                <p style={{ margin: "5px 0", fontWeight: "bold", color: "#333", fontSize: "0.85rem" }}>IM DEPARTMENT EVENT APPROVAL PORTAL</p>
                            </div>
                        </div>

                        <div style={{ marginBottom: "20px" }}>
                             <p className="label" style={{ marginBottom: "5px", color: "#666", fontSize: "0.9rem" }}>REFERENCE NO:</p>
                             <div className="ref-id" style={{ background: "#f1f2f6", padding: "12px", borderRadius: "8px", fontWeight: "bold", fontFamily: "monospace", fontSize: "1.2rem", border: "1px solid #ddd" }}>{refId}</div>
                        </div>

                        <div className="detail-row" style={{ display: "flex", marginBottom: "12px" }}><span className="label" style={{ width: "120px", fontWeight: "bold", color: "#666" }}>Event:</span> <span style={{ fontWeight: "700" }}>{event.title}</span></div>
                        <div className="detail-row" style={{ display: "flex", marginBottom: "12px" }}><span className="label" style={{ width: "120px", fontWeight: "bold", color: "#666" }}>Date:</span> <span style={{ fontWeight: "700" }}>{new Date(event.event_date).toLocaleDateString()}</span></div>
                        <div className="detail-row" style={{ display: "flex", marginBottom: "12px" }}><span className="label" style={{ width: "120px", fontWeight: "bold", color: "#666" }}>Venue:</span> <span style={{ fontWeight: "700" }}>{event.venue}</span></div>
                        <div className="detail-row" style={{ display: "flex", marginBottom: "12px" }}><span className="label" style={{ width: "120px", fontWeight: "bold", color: "#666" }}>Status:</span> <span style={{ color: "#27ae60", fontWeight: "800" }}>VERIFIED OFFICIAL</span></div>
                        
                        <div style={{ marginTop: "25px", borderTop: "1px dashed #eee", paddingTop: "15px" }}>
                            <div className="detail-row" style={{ display: "flex" }}><span className="label" style={{ width: "120px", fontWeight: "bold", color: "#666" }}>Organizer:</span> <span>{event.userEmail || "Department Member"}</span></div>
                        </div>
                        
                        <div className="qr-container" style={{ display: "flex", justifyContent: "center", marginTop: "40px" }}>
                            <div style={{ textAlign: "center" }}>
                                <p style={{ fontSize: "0.75rem", color: "#999", marginBottom: "8px", fontWeight: "bold" }}>SCAN TO VERIFY AUTHENTICITY</p>
                                <div style={{ background: "white", padding: "10px", borderRadius: "10px", border: "1px solid #eee", display: "inline-block" }}>
                                    <QRCodeSVG value={`http://localhost:3000/verify/${refId}`} size={120} />
                                </div>
                                <p style={{ fontSize: "10px", color: "#e67e22", marginTop: "10px", fontWeight: "bold", padding: "8px", border: "1px dashed #e67e22", borderRadius: "5px" }}>
                                    ⚠️ NOTICE: Valid only on {new Date(event.event_date).toLocaleDateString()} from 09:00 AM to 06:00 PM.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                <div style={{ display: "flex", gap: "10px", marginTop: "30px" }} className="no-print">
                    <button onClick={handlePrint} style={{ flex: 1, padding: "12px", background: "#4f8cff", color: "white", border: "none", borderRadius: "10px", fontWeight: "bold", cursor: "pointer" }}>
                        🖨️ Print / Download PDF
                    </button>
                    <button onClick={onClose} style={{ flex: 1, padding: "12px", background: "#f1f2f6", color: "#666", border: "none", borderRadius: "10px", fontWeight: "bold", cursor: "pointer" }}>
                        Cancel
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ReceiptModal;
