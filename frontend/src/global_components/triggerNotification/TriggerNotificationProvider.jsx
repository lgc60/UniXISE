import { useState } from "react";

import TriggerNotificationContext
    from "./TriggerNotificationContext";

import Notification
    from "./Notification";

export default function TriggerNotificationProvider({
    children
}) {

    const [notification, setNotification] =
        useState(null);

    const triggerNotification = (
        title,
        message,
        status = "success"
    ) => {

        setNotification({
            title,
            message,
            status
        });

        setTimeout(() => {

            setNotification(null);

        }, 4000);

    };

    return (

        <TriggerNotificationContext.Provider
            value={{
                triggerNotification
            }}
        >

            {children}

            <Notification
                notification={notification}
            />

        </TriggerNotificationContext.Provider>

    );

}