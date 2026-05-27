import React from 'react';
import ErrorPage from './ErrorPage';

const NotFound = () => {
  return (
    <ErrorPage
      statusCode={404}
      title="Page Not Found"
      message="The page you are looking for does not exist. It may have been moved or deleted."
      showDetails={false}
    />
  );
};

export default NotFound;
