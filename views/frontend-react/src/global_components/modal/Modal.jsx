import { useEffect, useState } from "react";

export default function Modal({
    modal,
    setModal
}) {

    if (!modal) {
        return null;
    }

    if(!modal.style) modal.style = "normal"



//#region supporto animazione di comparsa e scomparsa
    const [show, setShow] = useState(false);

    useEffect(() => {

    if (!modal) return;

    setShow(false);

    requestAnimationFrame(() => {

        setShow(true);

    });

}, [modal]);


const closeModal = () => {

    setShow(false);

    setTimeout(() => {

        setModal(null);

    }, 250);

};
//#endregion


    //#region modifica dello stile dell'icona e della classe per il btn del modal
    let modalIcon = null;

    let modalBtn = "btn-primary";

    switch (modal.style) {

    case "warning":

        modalBtn = "btn-danger";

        modalIcon =
            <svg width="24" height="24" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path>
                                </svg>;

        break;

    case "help":
        modalBtn = "btn-primary"
        modalIcon = <span class="material-symbols-outlined">help</span>;
        break;

    case "success":

        modalBtn = "btn-success";

        modalIcon =
            <span className="material-symbols-outlined">
                check_circle
            </span>;

        break;

}
//#endregion


    return (
        <div className={`modal-overlay ${show ? "show" : ""}`}>

            <div className="modal-card">

                <div className="modal-header">
                    <div className={modal.style === "warning" && "modal-warning-icon"}>
                        {modalIcon}   
                    </div>

                    <h2 className="modal-title">
                        {modal.title}
                    </h2>

                </div>

                <div className="modal-body">

                    {modal.content}

                </div>

                <div className="modal-actions">

                    <button
                        className="btn btn-outline"
                        onClick={() => {
                            closeModal();
                        }}
                    >
                        {
                            modal.cancelText ||
                            "Annulla"
                        }
                    </button>

                    <button
                        className={`btn ${modalBtn}`}
                        onClick={() => {

                            if (
                                modal.onConfirm
                            ) {

                                modal.onConfirm();

                            }

                            closeModal();

                        }}
                    >
                        {
                            modal.confirmText ||
                            "Conferma"
                        }
                    </button>

                </div>

            </div>

        </div>
    );

}