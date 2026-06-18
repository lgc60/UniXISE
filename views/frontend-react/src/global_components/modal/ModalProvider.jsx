import { useState } from "react";

import ModalContext from "./ModalContext";
import Modal from "./Modal";

export default function ModalProvider({ children }) {

    const [modal, setModal] = useState(null);

    const openModal = (modalData) => {

        setModal(modalData);

    };

    const closeModal = () => {

        setModal(null);

    };

    return (

        <ModalContext.Provider
            value={{
                openModal,
                closeModal
            }}
        >

            {children}

            <Modal
                modal={modal}
                setModal={setModal}
            />

        </ModalContext.Provider>

    );

}