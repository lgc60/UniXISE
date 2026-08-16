import { useEffect, useState, useRef } from "react";

export default function Timer({ dataInizio, dataScadenza, onExpire }) {

    const [secondi, setSecondi] = useState(null);
    const expireCalled = useRef(false);


    useEffect(() => {

        if (!dataScadenza)
            return;

        // nuovo conto alla rovescia -> resetto il guard di onExpire
        expireCalled.current = false;

        let interval;

        const aggiorna = () => {

            const rimasti =
                Math.floor(
                    (
                        new Date(dataScadenza)
                        -
                        new Date()
                    ) / 1000
                );

            const clamped = Math.max(0, rimasti);

            setSecondi(clamped);

            // arrivati a 0: fermo l'interval, altrimenti continuerebbe
            // a girare ogni secondo all'infinito
            if (clamped === 0 && interval) {
                clearInterval(interval);
            }

        };

        aggiorna();

        interval =
            setInterval(
                aggiorna,
                1000
            );

        return () =>
            clearInterval(interval);

    }, [dataScadenza]);

    useEffect(() => {

        // se arrivo alla fine, avvia la funzione da onExpire
        if (secondi !== null && secondi === 0 && !expireCalled.current) {
            expireCalled.current = true;
            onExpire?.();
        }

    }, [secondi]);



    //#region SUPERAMENTO DI META' DEL TEMPO - CAMBIO COLORE

    if (secondi === null)
        return <>--:--:--</>;

    const secondiTotali =
        Math.floor(
            (
                new Date(dataScadenza)
                -
                new Date(dataInizio)
            ) / 1000
        );

    const oltreMeta =
        secondi <= secondiTotali / 2;

    //#endregion




    const hh =
        String(
            Math.floor(secondi / 3600)
        ).padStart(2, "0");

    const mm =
        String(
            Math.floor(
                (secondi % 3600) / 60
            )
        ).padStart(2, "0");

    const ss =
        String(
            secondi % 60
        ).padStart(2, "0");

    return (<div className={oltreMeta ? "timer timer-danger" : "timer"}>{hh}:{mm}:{ss}</div>);
}