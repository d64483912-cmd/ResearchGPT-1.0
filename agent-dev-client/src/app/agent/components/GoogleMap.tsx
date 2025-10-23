import React, { useEffect, useState } from 'react';
import { registerComponent } from '@/lib/components/registry';
import { AsArgumentsProps, ComponentConfigT } from '@/lib/types';
import { cn } from '@/lib/utils';

import { Map, Marker, useApiIsLoaded, useMapsLibrary } from '@vis.gl/react-google-maps';

import { Loader } from '@/lib/components';

const config: ComponentConfigT = {
  componentName: 'GoogleMap',
  name: 'GoogleMap',
  description:
    'Google map component that represents google map with zoom controls, title and description',
  isStrictSchema: false,
  type: 'component',
  isStreaming: false,
  parameters: {
    type: 'object',
    properties: {
      location: {
        type: 'object',
        description: 'Geographical coordinates with longitude and latitude',
        properties: {
          address: {
            type: 'string',
            description: 'Address of the location',
          },
          lng: {
            type: 'number',
            description: 'Longitude of the location',
          },
          lat: {
            type: 'number',
            description: 'Latitude of the location',
          },
        },
        required: ['address'],
      },
      title: {
        type: 'string',
        description: 'Title of the card that is shown as large text',
      },
      description: {
        type: 'string',
        description: 'Description of the card, field containing the main content of the card',
      },
    },
    additionalProperties: false,
    required: ['location'],
  },
};

type Coordinates = {
  lng: number;
  lat: number;
  address?: string;
};

type GoogleMapProps = {
  location: Coordinates;
  title?: string;
  description?: string;
};

const GoogleMapComponent: React.FC<AsArgumentsProps<GoogleMapProps>> = ({ argumentsProps }) => {
  const [currentLocation, setCurrentLocation] = useState<Coordinates>();
  const { title, description, location } = argumentsProps;
  const [isError, setIsError] = useState(false);

  const geocoderLib = useMapsLibrary('geocoding');
  const apiIsLoaded = useApiIsLoaded();

  useEffect(() => {
    const fetchLocation = async () => {
      try {
        if (location?.lat && location?.lng) {
          setCurrentLocation({ lat: location.lat, lng: location.lng });
        } else if (location?.address && apiIsLoaded && geocoderLib) {
          const coordinates = await geocodeAddress(location.address);
          setCurrentLocation(coordinates as Coordinates);
        }
      } catch (error) {
        setIsError(true);
      }
    };

    if (!currentLocation) {
      fetchLocation();
    }
  }, [location, apiIsLoaded, geocoderLib, currentLocation]);

  const geocodeAddress = async (address: string): Promise<Coordinates | null> => {
    const geocoder = new geocoderLib!.Geocoder();
    const result = await geocoder.geocode({ address });
    const { lat, lng } = result.results[0].geometry.location;
    return { lat: lat(), lng: lng() };
  };

  const locationToString = () => {
    if (location?.address) {
      return location.address;
    }
    const coordinates = location as Coordinates;
    return `${coordinates.lat} ${coordinates.lng}`;
  };

  return (
    <section
      className={cn(
        'w-full max-w-container-xl flex justify-center items-center rounded-lg bg-card overflow-hidden',
        'p-[20px] md:p-[50px_80px_90px]',
      )}
    >
      <main className="flex flex-col items-center w-full max-w-container-lg md:max-w-full">
        <header className="flex flex-col justify-start items-center w-full max-w-container-content">
          {title && (
            <h1 className="text-primary mb-6 text-heading-xl font-bold tracking-tight text-center font-source-sans-pro max-w-container-content">
              {title}
            </h1>
          )}
        </header>
        {description && (
          <p
            className={cn(
              'max-w-container-content',
              'text-center text-lg font-medium font-source-sans-pro text-muted-foreground leading-[1.22] tracking-[-0.36px]',
              'mb-10',
            )}
          >
            {description}
          </p>
        )}
        {isError && (
          <div className="h-full w-full flex justify-center items-center mx-20">
            <p className="break-words break-all text-left font-source-sans-pro font-medium text-heading-lg text-secondary/80">
              Unfortunately, we could not find{' '}
              <span className="text-blue-500 hover:text-blue-700">{locationToString()}</span> on the
              map.
            </p>
          </div>
        )}
        {!isError && (
          <div className="flex justify-center items-center w-full h-full overflow-hidden rounded-md aspect-video">
            {!currentLocation && <Loader size="default" />}
            {currentLocation && (
              <Map
                style={{ width: '100%', height: '100%' }}
                defaultCenter={currentLocation}
                defaultZoom={15}
                gestureHandling={'greedy'}
                zoomControl={true}
                disableDefaultUI={true}
              >
                <Marker position={currentLocation} clickable={false} />
              </Map>
            )}
          </div>
        )}
      </main>
    </section>
  );
};

export default registerComponent(config)(function GoogleMap(
  props: AsArgumentsProps<GoogleMapProps>,
) {
  return <GoogleMapComponent {...props} />;
});
