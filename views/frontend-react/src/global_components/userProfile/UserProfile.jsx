import { useEffect, useState } from "react";

export default function UserProfile() {

    const [utente, setUtente] = useState(null);
    const [open, setOpen] = useState(false);

    useEffect(() => {

        fetch("/api/utenti/me")
            .then(r => r.json())
            .then(data => setUtente(data.user))
            .catch(() => {});

    }, []);


    const logout = async () => {

        await fetch(
            "/api/utenti/logout",
            {
                method: "POST"
            }
        );

        window.location = "../login_page/";

    };

    if (!utente) return null;

    return (

        <div className="user-profile-wrapper">

            <div
                className="user-profile"
                onClick={() => setOpen(!open)}
            >

                <div className="user-avatar">
                    {utente.nome[0].toUpperCase()}
                </div>

                <div className="user-info">

                    <span className="user-name">
                        {utente.nome}
                    </span>

                    <span className="user-role">
                        {
                            (utente.ruolo === "USER") ? "Utente" :
                            (utente.ruolo === "MANAGER") ? "Manager" :
                            "Superuser"
                        }
                    </span>

                </div>

            </div>

            {
                open && (

                    <div className="profile-dropdown">

                        <div>
                            <strong>
                                {utente.nome} {utente.cognome}
                            </strong>
                        </div>

                        <div>
                            {utente.email}
                        </div>

                        <hr />

                        <button
                            onClick={() =>
                                window.location =
                                "../manage_account/"
                            }
                        >
                            Gestisci account
                        </button>

                        <button
                            onClick={logout}
                        >
                            Logout
                        </button>

                    </div>

                )
            }

        </div>

    );

}


// ESPORTAZIONE DELLA FUNZIONE HELPER (named export)
export async function getUserInfo() {
    try {
        const r = await fetch("/api/utenti/me");
        const data = await r.json();
        return data.user; // Ritorna l'oggetto utente
    } catch {
        return null;
    }
}