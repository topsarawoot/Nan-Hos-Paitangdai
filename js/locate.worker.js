'use strict';
importScripts('../vendor/turf-boolean-point-in-polygon.js','walk.js','guidance.js','locate.js');
const tracker = Locate.create();
self.onmessage = ({data}) => {
  const {type, id, ...args} = data;
  try {
    if (!['init','step','flush','fix','setFloor'].includes(type)) throw Error('unknown operation');
    self.postMessage({id, ...tracker[type](args)});
  } catch (error) {
    self.postMessage({id, error:error.message});
  }
};
