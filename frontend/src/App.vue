<template>
  <a class="skip-link" href="#main">Skip to content</a>
  <header class="site-header">
    <div class="shell header-content">
      <RouterLink class="brand" to="/students">
        <span class="brand-mark" aria-hidden="true">SM</span>
        <span>Student Management</span>
      </RouterLink>
      <nav aria-label="Main navigation">
        <RouterLink to="/students">Students</RouterLink>
        <RouterLink to="/courses">Courses</RouterLink>
        <RouterLink to="/enrollments">Enrollments</RouterLink>
      </nav>
    </div>
  </header>
  <main id="main" class="shell" tabindex="-1">
    <RouterView />
  </main>
</template>
