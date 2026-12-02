(function(){
  const host = $('#or-fig'); if (!host) return;
  // written by demo/tendon/order_assets.py from the cached run in demo/tendon/order_data (do not edit by hand)
  const OR_DATA = {"scan":"2026-10-24_115844","key":"little","name":"Left little, person C","slicesInFinger":384,"firstSlice":0,"lastSlice":383,"slicesInScan":764,"lengthMm":63.97,"mm":[0.0,0.16,0.32,0.48,0.66,0.82,0.98,1.15,1.32,1.49,1.65,1.82,2.1,2.25,2.4,2.57,2.74,2.9,3.07,3.24,3.41,3.57,3.74,3.91,4.07,4.24,4.4,4.57,4.75,4.91,5.07,5.23,5.43,5.57,5.74,5.91,6.07,6.24,6.41,6.57,6.74,6.9,7.07,7.24,7.4,7.57,7.74,7.91,8.07,8.24,8.41,8.57,8.74,8.92,9.1,9.24,9.41,9.58,9.74,9.91,10.08,10.24,10.41,10.58,10.74,10.91,11.08,11.24,11.42,11.58,11.75,11.91,12.08,12.25,12.41,12.58,12.76,12.92,13.08,13.25,13.42,13.58,13.75,13.92,14.08,14.26,14.42,14.59,14.76,14.92,15.09,15.25,15.42,15.59,15.75,15.92,16.09,16.25,16.42,16.59,16.76,16.92,17.09,17.25,17.42,17.59,17.75,17.92,18.09,18.25,18.42,18.6,18.75,18.92,19.09,19.27,19.42,19.59,19.76,19.94,20.09,20.26,20.42,20.59,20.76,20.93,21.1,21.26,21.43,21.59,21.76,21.92,22.09,22.26,22.43,22.59,22.76,22.92,23.09,23.26,23.43,23.59,23.77,23.92,24.1,24.26,24.44,24.6,24.77,24.94,25.1,25.26,25.43,25.6,25.77,25.94,26.1,26.27,26.43,26.6,26.77,26.94,27.1,27.27,27.44,27.6,27.77,27.94,28.11,28.27,28.43,28.6,28.77,28.94,29.1,29.27,29.46,29.61,29.77,29.94,30.12,30.28,30.44,30.61,30.8,30.94,31.11,31.28,31.44,31.62,31.79,31.94,32.11,32.28,32.44,32.61,32.78,32.95,33.11,33.28,33.46,33.61,33.78,33.95,34.12,34.28,34.46,34.62,34.79,34.95,35.12,35.3,35.49,35.63,35.78,35.96,36.12,36.28,36.47,36.62,36.79,36.95,37.11,37.28,37.45,37.62,37.78,37.95,38.12,38.29,38.45,38.62,38.78,38.95,39.12,39.28,39.45,39.62,39.79,39.95,40.13,40.28,40.45,40.63,40.79,40.95,41.12,41.29,41.46,41.62,41.79,41.97,42.13,42.29,42.45,42.62,42.79,42.96,43.12,43.29,43.45,43.62,43.78,43.95,44.12,44.29,44.45,44.62,44.78,44.95,45.12,45.28,45.45,45.62,45.79,45.95,46.12,46.29,46.47,46.62,46.79,46.95,47.13,47.29,47.45,47.62,47.79,47.95,48.13,48.3,48.45,48.62,48.8,48.97,49.12,49.28,49.46,49.62,49.78,49.96,50.12,50.28,50.45,50.63,50.79,50.95,51.12,51.3,51.46,51.62,51.79,51.95,52.12,52.29,52.45,52.62,52.79,52.96,53.12,53.29,53.46,53.62,53.8,53.97,54.12,54.29,54.46,54.63,54.79,54.96,55.13,55.29,55.46,55.63,55.79,55.95,56.13,56.29,56.46,56.62,56.79,56.96,57.12,57.29,57.46,57.63,57.8,57.96,58.13,58.29,58.46,58.63,58.79,58.96,59.13,59.29,59.46,59.63,59.79,59.96,60.13,60.3,60.46,60.63,60.79,60.97,61.13,61.29,61.46,61.63,61.8,61.96,62.13,62.29,62.46,62.64,62.8,62.96,63.13,63.3,63.46,63.63,63.8,63.97],"share":[[0.0,0.998,0.002],[0.001,0.997,0.002],[0.017,0.979,0.004],[0.029,0.966,0.005],[0.011,0.986,0.003],[0.013,0.984,0.003],[0.001,0.999,0.001],[0.001,0.999,0.001],[0.001,0.998,0.001],[0.0,0.999,0.001],[0.0,0.999,0.001],[0.001,0.997,0.002],[0.001,0.98,0.02],[0.0,0.995,0.005],[0.0,0.985,0.015],[0.0,0.997,0.003],[0.01,0.939,0.051],[0.0,0.998,0.002],[0.219,0.723,0.059],[0.171,0.775,0.054],[0.013,0.977,0.009],[0.011,0.98,0.009],[0.0,1.0,0.0],[0.001,0.999,0.0],[0.212,0.781,0.007],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.06,0.939,0.001],[0.035,0.963,0.001],[0.974,0.025,0.001],[0.966,0.034,0.001],[0.966,0.033,0.001],[0.988,0.011,0.001],[0.844,0.152,0.004],[0.969,0.022,0.009],[0.988,0.011,0.001],[0.999,0.001,0.0],[0.999,0.0,0.0],[1.0,0.0,0.0],[1.0,0.0,0.0],[0.998,0.002,0.0],[0.998,0.001,0.0],[0.976,0.024,0.001],[0.976,0.024,0.001],[0.99,0.009,0.001],[0.998,0.002,0.0],[0.994,0.005,0.001],[0.999,0.0,0.0],[1.0,0.0,0.0],[1.0,0.0,0.0],[1.0,0.0,0.0],[0.999,0.0,0.0],[0.999,0.0,0.0],[1.0,0.0,0.0],[0.999,0.0,0.0],[1.0,0.0,0.0],[1.0,0.0,0.0],[0.999,0.0,0.0],[0.993,0.005,0.003],[0.999,0.0,0.0],[0.999,0.001,0.0],[0.999,0.001,0.0],[0.998,0.001,0.0],[0.999,0.001,0.0],[0.998,0.001,0.0],[0.999,0.001,0.0],[0.999,0.001,0.0],[0.999,0.001,0.0],[0.999,0.001,0.0],[0.995,0.005,0.0],[0.941,0.058,0.0],[0.995,0.005,0.0],[0.998,0.001,0.0],[0.999,0.001,0.0],[0.999,0.001,0.0],[1.0,0.0,0.0],[1.0,0.0,0.0],[1.0,0.0,0.0],[1.0,0.0,0.0],[1.0,0.0,0.0],[1.0,0.0,0.0],[1.0,0.0,0.0],[0.998,0.002,0.0],[1.0,0.0,0.0],[1.0,0.0,0.0],[1.0,0.0,0.0],[1.0,0.0,0.0],[1.0,0.0,0.0],[1.0,0.0,0.0],[1.0,0.0,0.0],[1.0,0.0,0.0],[1.0,0.0,0.0],[1.0,0.0,0.0],[1.0,0.0,0.0],[1.0,0.0,0.0],[1.0,0.0,0.0],[1.0,0.0,0.0],[1.0,0.0,0.0],[1.0,0.0,0.0],[1.0,0.0,0.0],[1.0,0.0,0.0],[0.999,0.001,0.0],[0.999,0.001,0.0],[0.998,0.002,0.0],[0.999,0.001,0.0],[1.0,0.0,0.0],[0.387,0.612,0.001],[1.0,0.0,0.0],[0.999,0.001,0.0],[0.999,0.001,0.0],[0.958,0.042,0.0],[0.926,0.074,0.0],[0.989,0.011,0.0],[0.992,0.008,0.0],[0.999,0.001,0.0],[0.999,0.001,0.0],[0.999,0.001,0.0],[0.998,0.002,0.0],[0.991,0.009,0.0],[0.998,0.001,0.0],[0.999,0.001,0.0],[0.994,0.006,0.0],[0.998,0.002,0.0],[0.933,0.067,0.0],[1.0,0.0,0.0],[1.0,0.0,0.0],[1.0,0.0,0.0],[1.0,0.0,0.0],[1.0,0.0,0.0],[1.0,0.0,0.0],[1.0,0.0,0.0],[1.0,0.0,0.0],[1.0,0.0,0.0],[1.0,0.0,0.0],[1.0,0.0,0.0],[1.0,0.0,0.0],[1.0,0.0,0.0],[1.0,0.0,0.0],[1.0,0.0,0.0],[1.0,0.0,0.0],[1.0,0.0,0.0],[1.0,0.0,0.0],[1.0,0.0,0.0],[1.0,0.0,0.0],[1.0,0.0,0.0],[1.0,0.0,0.0],[1.0,0.0,0.0],[1.0,0.0,0.0],[0.997,0.002,0.0],[0.998,0.002,0.0],[0.999,0.0,0.0],[0.999,0.001,0.0],[1.0,0.0,0.0],[1.0,0.0,0.0],[0.984,0.016,0.0],[0.202,0.798,0.0],[0.204,0.795,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.166,0.834,0.0],[0.157,0.843,0.0],[0.493,0.507,0.0],[0.0,1.0,0.0],[0.314,0.686,0.0],null,null,[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,0.952,0.048],[0.0,1.0,0.0],[0.0,0.999,0.001],[0.0,0.999,0.001],[0.0,0.999,0.001],[0.0,0.998,0.002],[0.0,1.0,0.0],[0.0,0.999,0.001],[0.0,0.974,0.026],[0.0,0.993,0.007],[0.0,0.974,0.025],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,1.0,0.0],[0.0,0.987,0.013],[0.0,0.993,0.007],[0.0,0.661,0.339],[0.0,0.812,0.188],[0.0,0.469,0.531],[0.0,0.621,0.379],[0.0,0.023,0.977],[0.0,0.0,0.999],[0.0,0.39,0.61],[0.0,0.0,0.999],[0.0,0.001,0.999],[0.0,0.0,1.0],[0.0,0.0,1.0],[0.0,0.0,1.0],[0.0,0.0,1.0],[0.0,0.0,1.0],[0.0,0.0,1.0],[0.0,0.0,1.0],[0.0,0.0,1.0],[0.0,0.0,1.0],[0.0,0.0,1.0],[0.0,0.0,1.0],[0.0,0.0,1.0],[0.0,0.0,1.0],[0.0,0.0,1.0],[0.0,0.0,1.0],[0.0,0.001,0.999],[0.0,0.0,0.999],[0.0,0.003,0.997],[0.0,0.0,1.0],[0.0,0.0,0.999],[0.0,0.0,1.0],[0.0,0.012,0.988],[0.0,0.001,0.999],[0.0,0.001,0.999],[0.0,0.004,0.996],[0.0,0.018,0.981],[0.0,0.055,0.944],[0.0,0.021,0.979],[0.0,0.067,0.932],[0.0,0.09,0.91],[0.0,0.097,0.903],[0.0,0.065,0.935],[0.0,0.056,0.944],[0.0,0.023,0.977],[0.0,0.031,0.969],[0.0,0.002,0.998],[0.0,0.001,0.999],[0.0,0.0,0.999],[0.0,0.0,1.0],[0.0,0.0,1.0],[0.0,0.0,1.0],[0.0,0.0,1.0],[0.0,0.0,1.0],[0.0,0.0,1.0],[0.0,0.0,1.0],[0.0,0.0,1.0],[0.0,0.0,1.0],[0.0,0.0,1.0],[0.0,0.0,1.0],[0.0,0.0,1.0],[0.0,0.0,1.0],[0.0,0.0,1.0],[0.0,0.0,1.0],[0.0,0.0,1.0],[0.0,0.0,1.0],[0.0,0.0,1.0],[0.0,0.0,1.0],[0.0,0.0,1.0],[0.0,0.0,1.0],[0.0,0.0,1.0],[0.0,0.0,1.0],[0.0,0.0,1.0],[0.0,0.0,1.0],[0.0,0.0,1.0],[0.001,0.0,0.999],[0.001,0.0,0.999],[0.001,0.0,0.999],[0.001,0.0,0.999],null,null,null,null,null,null,null,null,null,null,null,null,null],"before":[2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,2,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,2,2,2,2,2,2,2,2,2,2,2,2,2,0,0,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,3,2,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,0,0,0,0,0,0,0,0,0,0,0,0,0],"after":[1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,2,2,2,2,2,2,2,2,2,2,2,2,2,0,0,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,0,0,0,0,0,0,0,0,0,0,0,0,0],"path":[1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3],"withBone":369,"renamed":33,"renamedBy":{"1->2":0,"1->3":0,"2->1":32,"2->3":0,"3->1":0,"3->2":1},"renamedStretches":[[0.0,5.07,31],[18.09,18.09,1],[49.46,49.46,1]],"afterBounds":{"1":[0.0,26.1],"2":[26.27,49.62],"3":[49.78,61.8]},"seconds":693.0,"device":"CPU"};
  const D = OR_DATA; if (!D.mm) return;
  const W = 1078, AREA = 80, ROWH = 24, PITCH = 28;      // the rows under the picture: three of 24 px, 4 px apart
  const ink = css('--ink'), ink2 = css('--ink-2'), rule = css('--rule'), white = css('--white');
  const bones = STRUCT.filter(s => s.kind === 'bone');
  const n = D.mm.length, half = (D.mm[n - 1] - D.mm[0]) / (n - 1) / 2;

  // the finger chart of the left little finger: picture only, an empty band for the rows of each state, the ruler
  const svg = svgOf(W, 10, 'The left little finger seen from the side, with the bone the model names in each slice');
  host.append(svg);
  const P = drawFinger(svg, { scene: D.key, x: 0, y: 0, w: W, depth: [0.5, 6.62], marks: 12 + AREA + 4, ruler: true });
  svg.setAttribute('height', P.bottom); svg.setAttribute('viewBox', `0 0 ${W} ${P.bottom}`);
  const A0 = P.marks.top + 12, rowY = r => A0 + r * PITCH;
  const ROWLAB = `font-size:15.5px;fill:${ink2}`;
  const gutter = (g, y, s) => tx(g, P.gutterX, y, s, ROWLAB, 'end', 18);
  const layer = () => { const g = el('g'); svg.append(g); return g; };

  // one thin column per slice, framed by a hairline
  function columns(g, y, h, colorOf, opacityOf = () => 1){
    D.mm.forEach((m, i) => {
      const c = colorOf(i); if (!c) return;
      const a = P.x(m - half), b = P.x(m + half);
      g.append(el('rect', { x: a.toFixed(2), y, width: (b - a + 0.6).toFixed(2), height: h, fill: c, 'fill-opacity': opacityOf(i) }));
    });
    g.append(el('rect', { x: P.x(-half), y: y - .5, width: P.x(D.mm[n - 1] + half) - P.x(-half), height: h + 1, fill: 'none', stroke: rule }));
  }
  const boneColor = k => k ? bones[k - 1].fill : null;

  /* state 1: the bone the model names in each slice on its own, and the stretches the rule will rename */
  const g1 = layer();
  gutter(g1, rowY(0) + ROWH / 2 - 4, "the model's\nbone per slice");
  columns(g1, rowY(0), ROWH, i => boneColor(D.before[i]));
  const red = css('--tuned'), my = rowY(1) + 2;
  D.renamedStretches.forEach(([a, b, c], j) => {
    const xa = P.x(a - half) - 1, xb = P.x(b + half) + 1;
    g1.append(el('path', { d: `M${xa} ${my}v6H${xb}v-6`, fill: 'none', stroke: red, 'stroke-width': DS.stroke }));
    const named = bones[D.before[D.mm.findIndex(m => m >= a - 1e-6)] - 1].plain.toLowerCase();
    const text = c > 1 ? `${c} slices named ${named}` : '1 slice';
    tx(g1, j ? (xa + xb) / 2 : xa, my + 26, text, `font-size:15.5px;fill:${red}`, j ? 'middle' : 'start');
  });

  /* state 2: how strongly each slice votes for each bone, and the best path that only moves on to the next bone */
  const g2 = layer();
  bones.forEach((s, r) => {
    gutter(g2, rowY(r) + ROWH / 2 + 5, s.plain);
    columns(g2, rowY(r), ROWH, i => D.share[i] ? s.fill : null, i => D.share[i] ? Math.max(0.04, D.share[i][r]) : 0);
  });
  const cy = r => rowY(r) + ROWH / 2;
  let d = '', prev = null;
  D.path.forEach((p, i) => {
    const x = P.x(D.mm[i] - half).toFixed(1), r = p - 1;
    if (prev === null) d += `M${x} ${cy(r)}`; else if (r !== prev) d += `H${x}V${cy(r)}`;
    prev = r;
  });
  d += `H${P.x(D.mm[n - 1] + half).toFixed(1)}`;
  g2.append(el('path', { d, fill: 'none', stroke: white, 'stroke-width': 6, 'stroke-linejoin': 'miter', 'stroke-opacity': .9 }));
  g2.append(el('path', { d, fill: 'none', stroke: ink, 'stroke-width': 2.5, 'stroke-linejoin': 'miter' }));

  /* state 3: the bones before (thin) and after the rule */
  const g3 = layer();
  gutter(g3, rowY(0) + ROWH / 2 + 5, 'before');
  columns(g3, rowY(0) + 6, 12, i => boneColor(D.before[i]));
  gutter(g3, rowY(1) + ROWH / 2 + 5, 'after ordering');
  columns(g3, rowY(1), ROWH, i => boneColor(D.after[i]));

  // the companion column: a key per state, and the Dice before and after as a small table
  const empty = `<i class="sw" style="background:${white};border-color:${css('--token-line')}"></i>`;
  $('#or-key0').innerHTML = keyHTML(bones.map(s => ({ k: s.k, name: s.plain }))) + `<span class="k">${empty}too little bone to tell</span>`;
  $('#or-key1').innerHTML =
    `<span class="k"><i class="sw or-ramp"></i>darker: a stronger vote for that bone</span>` +
    `<span class="k"><i class="or-line"></i>the best path that never goes back</span>`;
  const C = R2.runs.context.person, r3 = v => (+v).toFixed(3);
  const rowOf = (name, k) => `<span>${name}</span><span class="r">${r3(C.unordered[k])}</span><span class="r">${r3(C.dice[k])}</span><span class="r g">${r3(C.unorderedIou[k])}</span><span class="r">${r3(C.iou[k])}</span>`;
  $('#or-dice').innerHTML = `<span class="h"></span><span class="h r c2">Dice</span><span class="h r c2">IoU</span>` +
    `<span class="h">DINOv3 context</span><span class="h r">before</span><span class="h r">after</span><span class="h r pl">before</span><span class="h r">after</span>` +
    bones.map(s => rowOf(swatch(s.k) + s.plain, s.k)).join('') + rowOf('Mean of the five', 'mean5');
  $('#or-p2').textContent = `After the ordering rule each bone is one stretch, in order, so each bone gets a length. On the ${C.scans} held-out scans the mean Dice of the app’s DINOv3 model barely moves, from ${r3(C.unordered.mean5)} to ${r3(C.dice.mean5)}. The rule is there to give a valid anatomy.`;
  const [first] = D.renamedStretches;
  $('#or-text p[data-s="0"]').textContent = `Along a finger the three bones always come in the same order and never come back. But the model names the bone of each slice on its own: on this finger ${D.renamed} of the ${D.withBone} slices with bone break the order, ${first[2]} of them in the first ${Math.round(first[1])} mm.`;

  /* states 4 and 5: the plate rule on the left middle finger of person E (scan 1), from R2.plateRule */
  const PR = R2.plateRule && R2.plateRule.context;
  const PS = PR && PR.scans.find(s => s.id === '2026-11-18_120844');
  let svg2 = null;
  const srcText = { old: $('#or-src').textContent, plate: '' };
  if (PS && PS.slices && FINGER_SCENES.emiddle){
    const SC = R2.scans.find(s => s.id === PS.id), Q = PS.slices, m = Q.mm.length;
    const qh = (Q.mm[m - 1] - Q.mm[0]) / (m - 1) / 2;
    // the same picture height as the little finger above: depth range = that height at this finger's scale
    const picH = P.yBottom - P.yTop, scale = (W - 136) / FINGER_SCENES.emiddle.lengthMm;
    svg2 = svgOf(W, P.bottom, `The ${SC.name.toLowerCase()} seen from the side, with the bones before and after the plate rule`);
    host.append(svg2);
    const P2 = drawFinger(svg2, { scene: 'emiddle', x: 0, y: 0, w: W, depth: [0.45, 0.45 + picH / scale], marks: 12 + AREA + 4, ruler: true });
    svg2.setAttribute('height', P.bottom); svg2.setAttribute('viewBox', `0 0 ${W} ${P.bottom}`);
    const T = P2.marks.top, H = 18, Y = [T + 10, T + 34, T + 58];
    const cols2 = (y, colorOf) => {
      Q.mm.forEach((mm, i) => {
        const c = colorOf(i); if (!c) return;
        const a = P2.x(mm - qh), b = P2.x(mm + qh);
        svg2.append(el('rect', { x: a.toFixed(2), y, width: (b - a + 0.6).toFixed(2), height: H, fill: c }));
      });
      svg2.append(el('rect', { x: P2.x(-qh), y: y - .5, width: P2.x(Q.mm[m - 1] + qh) - P2.x(-qh), height: H + 1, fill: 'none', stroke: rule }));
    };
    const lab2 = (y, s) => tx(svg2, P2.gutterX, y + H / 2 + 5, s, ROWLAB, 'end', 18);
    lab2(Y[0], 'before'); cols2(Y[0], i => boneColor(Q.boneBefore[i]));
    lab2(Y[1], 'plates');
    cols2(Y[1], i => { const k = Q.plateAfter[i]; return k ? structOf(k).fill : null; });
    lab2(Y[2], 'after'); cols2(Y[2], i => boneColor(Q.boneAfter[i]));
    // the end of each plate, through the three rows: where its joint is
    ['pip', 'dip'].forEach(k => {
      const x = P2.x(PS.plateEnds[k]).toFixed(1);
      svg2.append(el('path', { d: `M${x} ${Y[0] - 4}V${Y[2] + H + 4}`, stroke: ink, 'stroke-width': DS.stroke, fill: 'none' }));
    });
    // the switch the rule moved, as a red arrow in its own row under the bones
    const ay = Y[2] + H + 14, [hl, hw] = DS.head;
    ['pip', 'dip'].forEach((k, j) => {
      const from = PS.switchBefore[j], to = PS.switchAfter[k];
      if (from == null || Math.abs(from - to) < 0.05) return;
      const xa = P2.x(from), xb = P2.x(to), dir = Math.sign(xb - xa);
      svg2.append(el('path', { d: `M${xa.toFixed(1)} ${ay - 7}v14M${xa.toFixed(1)} ${ay}H${(xb - dir * hl).toFixed(1)}`, stroke: red, 'stroke-width': DS.stroke, fill: 'none' }));
      svg2.append(el('path', { d: `M${xb.toFixed(1)} ${ay}l${-dir * hl} ${-hw / 2}v${hw}z`, fill: red }));
      tx(svg2, dir < 0 ? xb - 10 : xb + 10, ay + 5, `switch moved ${f1(Math.abs(from - to))} mm`, `font-size:15.5px;fill:${red}`, dir < 0 ? 'end' : 'start');
    });

    const dipEnd = PS.plateEnds.dip, dipFrom = PS.switchBefore[1], dipTo = PS.switchAfter.dip;
    $('#or-p3').textContent = `A volar plate, the pad on the palm side of a joint, ends where its joint is. The plate rule keeps one plate per joint, then moves a bone switch more than 1 mm past its plate back to 1 mm. Here the model said middle bone ${f1(dipFrom - dipEnd)} mm past the DIP plate.`;
    $('#or-key3').innerHTML = keyHTML([
      { ks: bones.map(s => s.k), name: 'Bones' },
      { k: 'pip', name: 'PIP plate' }, { k: 'dip', name: 'DIP plate' }]) +
      `<span class="k"><i class="or-tick"></i>end of a plate: its joint</span>` +
      `<span class="k"><i class="or-arr"></i>the switch the rule moved</span>`;

    // the plate rule on every model, mean of the five: the app's DINOv3 model first and in red, the others under it
    const MODELS = [['context', 'DINOv3 context'], ['base', 'DINOv3 base'], ['resenc', 'nnU-Net 3D'], ['nnf', 'nnFoundation 3D']]
      .filter(([k]) => R2.plateRule[k]);
    const row2 = ([k, name]) => { const r = R2.plateRule[k], B = r.before.mean5, A = r.after.mean5, c = k === 'context' ? ' t' : ' o';
      return `<span class="${c}">${name}</span><span class="r${c}">${r3(B[0])}</span><span class="r${c}">${r3(A[0])}</span><span class="r g${c}">${r3(B[1])}</span><span class="r${c}">${r3(A[1])}</span>`; };
    $('#or-dice2').innerHTML = `<span class="h"></span><span class="h r c2">Dice</span><span class="h r c2">IoU</span>` +
      `<span class="h">Mean of the five</span><span class="h r">before</span><span class="h r">after</span><span class="h r pl">before</span><span class="h r">after</span>` +
      MODELS.map(row2).join('');
    const gains = MODELS.slice(1).map(([k]) => R2.plateRule[k].after.mean5[0] - R2.plateRule[k].before.mean5[0]);
    $('#or-p4').textContent = `On the app’s model, DINOv3 context, the plate rule raises the mean Dice from ${r3(PR.before.mean5[0])} to ${r3(PR.after.mean5[0])} and the distal bone from ${r3(PR.before.distal[0])} to ${r3(PR.after.distal[0])}. It is better on ${PR.better} scans, worse on ${PR.worse} and the same on ${PR.same}. The other three models gain ${r3(Math.min(...gains))} to ${r3(Math.max(...gains))}.`;
    srcText.plate = `Left middle finger of person E, scan 1. Scores: 16 scans, one person held out at a time; the 1 mm was tuned on these scans.`;
  }

  const layers = [g1, g2, g3];
  hooks['s-order'] = st => {
    const plate = st >= 3 && svg2;
    svg.style.display = plate ? 'none' : '';
    if (svg2) svg2.style.display = plate ? '' : 'none';
    layers.forEach((g, i) => g.style.display = i === st ? '' : 'none');
    $$('#or-text p, #or-side > *').forEach(p => p.style.display = +p.dataset.s === st ? '' : 'none');
    $('#or-src').textContent = plate ? srcText.plate : srcText.old;
  };
  hooks['s-order'](0);
})();
