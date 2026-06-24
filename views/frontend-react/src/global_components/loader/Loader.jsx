import { useEffect, useState } from "react";

export default function Loader() {

    return (
        <div className="workspace-wrapper" style={{ padding: '100px 24px', textAlign: 'center' }}>
        <div className="console-output empty">Caricamento in corso...</div>
      </div>
    )

}