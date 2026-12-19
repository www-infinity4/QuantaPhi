# Bubbles Sensor Data Pilot

Download `index.html` and open it in a browser, then select **Load synthetic example**. No account, paid API, real sensor, or server is needed. An authorized lab can also supply a local JSON export in the format shown on the page. The pilot doesn't upload an input file or keep it after the page closes. **Save Bubbles Brain JSON** explicitly downloads a local summary. Brain ingestion and any live lab adapter are not connected.

The display compares the two latest readings of one metric, preserving the reported source, unit, and timestamps. An imported source is self-reported, not authenticated. The button maps a rising trend to one vibration and a falling trend to two; the trend is always shown in text. This representation is not a measurement, a gas detector, or a safety alarm.

## Established technology

- [OGC SensorThings API](https://www.ogc.org/standards/sensorthings/) is an open standard for exchanging instrument observations. A future read-only adapter could map an authorized feed's observation time, metric, unit, and source into this format. First verify the source identity, permissions, and measurement quality; preserve missing and stale data rather than inventing readings.
- [W3C Vibration API](https://www.w3.org/TR/vibration/) describes tactile output. The phone does not obtain observations from its vibration motor. [NASA sonification](https://www.nasa.gov/data-sonifications/) is a separate example of mapping recorded measurements to sound, not extracting speech.

## Repeatable check

Run `node pilot.test.cjs` from this folder. Tests simulate the DOM and vibration API, exercise ordering, invalid input, export, and stale reads; they do not establish physical device vibration or a live lab connection.
