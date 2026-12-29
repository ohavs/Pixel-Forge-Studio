cmake_minimum_required(VERSION 3.22.1)
project(cut CXX)
set(CMAKE_CXX_STANDARD 17)
add_library(cut SHARED cut.cpp)
# always fast: a debug build of these sums would take minutes. Infinities and "not a number" never come out of them
target_compile_options(cut PRIVATE -O3 -ffast-math -ffp-contract=fast -fvisibility=hidden)
target_link_options(cut PRIVATE -Wl,-z,max-page-size=16384)
target_link_libraries(cut jnigraphics)
