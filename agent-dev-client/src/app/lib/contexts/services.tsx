import { createContext } from 'react';
import { Container } from '../../container';

export const ServicesContext = createContext<Container | undefined>(undefined);
