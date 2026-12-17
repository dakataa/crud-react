import React, { HTMLAttributes, PropsWithChildren } from 'react';
import type { TranslationFunction } from '@crud-react/component/Translation.tsx';
import type { Breakpoint } from '@crud-react/helper/MediaQuery.ts';

export enum Environment {
    PROD = 'prod',
    DEV = 'dev',
    TEST = 'test'
}

export type ConfigLink = {
    path?: string;
    prefix?: string;
    includePrefix?: boolean;
};

export type Templates = { [path: string]: () => Promise<any> };

export type Config = {
    env?: Environment | string;
    link?: ConfigLink;
    templates?: { [path: string]: () => Promise<any> };
    locale?: string;
    currency?: string;
    timezone?: string;
    translate?: TranslationFunction;
    options?: {
        // Standard HTML Elements
        HTMLTableElement?: HTMLAttributes<HTMLTableElement>;
        // Crud Components
        GridView?: HTMLAttributes<HTMLDivElement>;
        AutoView?: {
            // Width from which AutoView shows the table. Default: "md".
            breakpoint?: Breakpoint | number;
        };
    };
};

const ConfigContext = React.createContext<Config>({
    env: Environment.PROD
});

export function UseConfig(): Config {
    return React.useContext<Config>(ConfigContext);
}

export function ConfigProvider({ config, ...props }: { config: Config } & PropsWithChildren) {
    const parentConfig = UseConfig();

    // Options are merged per component, so a nested provider that sets one
    // component's options keeps the options of the others.
    return (
        <ConfigContext.Provider
            value={{
                ...(parentConfig || {}),
                ...config,
                options: {
                    ...(parentConfig?.options || {}),
                    ...(config.options || {})
                }
            }}>
            {props.children}
        </ConfigContext.Provider>
    );
}
