import type {PropsWithChildren} from "react";
import {useCallback} from "react";
import {UseDataProvider} from "@crud-react/context/GetData.tsx";
import type {ViewType} from "@crud-react/type/ViewType.tsx";
import type {ListType} from "@crud-react/type/ListType.tsx";

type IsActionGrantedProps = {
    name: string
};

const useActionGranted = () => {
    const {results: data}: { results?: ViewType | ListType } = UseDataProvider() || {};

    const isActionGranted = useCallback((name: string): boolean => {
        return Object.values(data?.action || {}).some(action => action.name === name);
    }, [data]);

    return {
        isActionGranted
    }
}

const IsActionGranted = ({name, children}: IsActionGrantedProps & PropsWithChildren) => {
    const {isActionGranted} = useActionGranted();

    if (!isActionGranted(name)) {
        return;
    }

    return <>{children}</>;
}

export {IsActionGranted as default, useActionGranted};
