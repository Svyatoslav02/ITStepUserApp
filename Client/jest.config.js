module.exports = {
  preset: 'jest-expo',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  testMatch: ['<rootDir>/__tests__/**/*.test.js'],
  clearMocks: true,
  restoreMocks: true,
  collectCoverageFrom: [
    'src/features/favorites/services/savedPlacesStorage.js',
    'src/features/cities/services/cityService.js',
    'src/features/places/hooks/usePlace.js',
    'src/features/dayPlans/hooks/useDayPlans.js',
    'src/features/dayPlans/services/dayPlansStorage.js',
    'src/shared/utils/placeActions.js',
    'src/shared/utils/dayPlanDistance.js',
    'src/shared/components/StateViews.js',
  ],
  coverageReporters: ['text', 'lcov'],
};
