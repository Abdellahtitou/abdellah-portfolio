<script setup lang="ts">
import Navbar from './components/Navbar.vue'
import Hero from './components/Hero.vue'
import About from './components/About.vue'
import Skills from './components/Skills.vue'
import Experience from './components/Experience.vue'
import Education from './components/Education.vue'
import Projects from './components/Projects.vue'
import ProjectArchitecture from './components/ProjectArchitecture.vue'
import Contact from './components/Contact.vue'
import Footer from './components/Footer.vue'

import { onMounted } from "vue";

onMounted(() => {
  fetch("/api/visitor", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      referrer: document.referrer || null,
      page: window.location.pathname,
      userAgent: navigator.userAgent,
    }),
  }).catch((error) => {
    console.error("Visitor notification error:", error);
  });
});
</script>

<template>
  <Navbar />

  <main class="relative overflow-hidden bg-[var(--bg-primary)]">
    <div class="absolute inset-x-0 top-0 h-80 bg-[radial-gradient(circle_at_top,_rgba(56,189,248,0.12),_transparent_60%)]" />
    <div class="absolute inset-x-0 top-[30rem] h-96 bg-[radial-gradient(circle_at_center,_rgba(56,189,248,0.06),_transparent_60%)]" />

    <div class="relative z-10">
      <Hero />
      <About />
      <Skills />
      <Experience />
      <Education />
      <Projects />
      <ProjectArchitecture />
      <Contact />
    </div>
  </main>

  <Footer />
</template>
