import { useEffect, useState } from "react";

export default function Notification({
    notification
}) {

    if (!notification) {
        return null;
    }


    return (
        <div
            className="toast-notification show"
            style={{
                borderLeftColor:
                    notification.status === "success"
                        ? "var(--accent-success)"
                        : notification.status === "error"
                        ? "var(--accent-danger)"
                        : "var(--accent-warning)"
            }}
        >

            {
                (notification.status === "success") ? (
                    <span className="material-symbols-outlined" style={{color:'var(--accent-success)'}}>check_circle</span>
                ) : (notification.status === "warning") ? (
                    <span className="material-symbols-outlined" style={{color:'var(--accent-warning)'}}>warning</span>
                ) : (
                    <span className="material-symbols-outlined" style={{color:'var(--accent-danger)'}}>error</span>
                )
            }

            <div>

                <div className="toast-title">
                    {notification.title}
                </div>

                <div className="toast-desc">
                    {notification.message}
                </div>

            </div>

        </div>
    );

}