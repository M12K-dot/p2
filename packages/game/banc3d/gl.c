#include <node_api.h>
#include <stdint.h>
#include <stdio.h>
#include <string.h>
#include <stdlib.h>
#include <dlfcn.h>
#include <X11/Xlib.h>
static int I(napi_env e,napi_value v){napi_valuetype t;napi_typeof(e,v,&t);if(t==napi_boolean){bool b;napi_get_value_bool(e,v,&b);return b;}if(t!=napi_number)return 0;double d;napi_get_value_double(e,v,&d);return (int)(int64_t)d;}
static double D(napi_env e,napi_value v){double d=0;napi_get_value_double(e,v,&d);return d;}
static void*B(napi_env e,napi_value v,size_t*len){napi_valuetype t;napi_typeof(e,v,&t);if(len)*len=0;if(t!=napi_object)return 0;bool b;napi_is_typedarray(e,v,&b);void*p=0;if(b){napi_typedarray_type k;size_t n,o;napi_value a;napi_get_typedarray_info(e,v,&k,&n,&p,&a,&o);static const int S[]={1,1,1,2,2,4,4,4,8,8,8,2};if(len)*len=n*S[k];return p;}napi_is_dataview(e,v,&b);if(b){size_t n,o;napi_value a;napi_get_dataview_info(e,v,&n,&p,&a,&o);if(len)*len=n;return p;}napi_is_arraybuffer(e,v,&b);if(b){size_t n;napi_get_arraybuffer_info(e,v,&p,&n);if(len)*len=n;return p;}return 0;}
static napi_value N(napi_env e,double d){napi_value o;napi_create_double(e,d,&o);return o;}
static napi_value S(napi_env e,const char*s){napi_value o;napi_create_string_utf8(e,s?s:"",NAPI_AUTO_LENGTH,&o);return o;}
#define ARGS size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);
#define F(x) static napi_value f_##x(napi_env e,napi_callback_info c)
static void (*p_activeTexture)(int);
static napi_value f_activeTexture(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);p_activeTexture(a0);return 0;}
static void (*p_attachShader)(int,int);
static napi_value f_attachShader(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);int a1=I(e,v[1]);p_attachShader(a0,a1);return 0;}
static void (*p_bindAttribLocation)(int,int,const char*);
static napi_value f_bindAttribLocation(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);int a1=I(e,v[1]);char a2[512];{size_t l;napi_get_value_string_utf8(e,v[2],a2,512,&l);}p_bindAttribLocation(a0,a1,a2);return 0;}
static void (*p_bindBuffer)(int,int);
static napi_value f_bindBuffer(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);int a1=I(e,v[1]);p_bindBuffer(a0,a1);return 0;}
static void (*p_bindBufferBase)(int,int,int);
static napi_value f_bindBufferBase(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);int a1=I(e,v[1]);int a2=I(e,v[2]);p_bindBufferBase(a0,a1,a2);return 0;}
static void (*p_bindFramebuffer)(int,int);
static napi_value f_bindFramebuffer(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);int a1=I(e,v[1]);p_bindFramebuffer(a0,a1);return 0;}
static void (*p_bindRenderbuffer)(int,int);
static napi_value f_bindRenderbuffer(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);int a1=I(e,v[1]);p_bindRenderbuffer(a0,a1);return 0;}
static void (*p_bindTexture)(int,int);
static napi_value f_bindTexture(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);int a1=I(e,v[1]);p_bindTexture(a0,a1);return 0;}
static void (*p_bindVertexArray)(int);
static napi_value f_bindVertexArray(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);p_bindVertexArray(a0);return 0;}
static void (*p_blendColor)(float,float,float,float);
static napi_value f_blendColor(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);float a0=(float)D(e,v[0]);float a1=(float)D(e,v[1]);float a2=(float)D(e,v[2]);float a3=(float)D(e,v[3]);p_blendColor(a0,a1,a2,a3);return 0;}
static void (*p_blendEquation)(int);
static napi_value f_blendEquation(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);p_blendEquation(a0);return 0;}
static void (*p_blendEquationSeparate)(int,int);
static napi_value f_blendEquationSeparate(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);int a1=I(e,v[1]);p_blendEquationSeparate(a0,a1);return 0;}
static void (*p_blendFunc)(int,int);
static napi_value f_blendFunc(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);int a1=I(e,v[1]);p_blendFunc(a0,a1);return 0;}
static void (*p_blendFuncSeparate)(int,int,int,int);
static napi_value f_blendFuncSeparate(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);int a1=I(e,v[1]);int a2=I(e,v[2]);int a3=I(e,v[3]);p_blendFuncSeparate(a0,a1,a2,a3);return 0;}
static void (*p_blitFramebuffer)(int,int,int,int,int,int,int,int,int,int);
static napi_value f_blitFramebuffer(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);int a1=I(e,v[1]);int a2=I(e,v[2]);int a3=I(e,v[3]);int a4=I(e,v[4]);int a5=I(e,v[5]);int a6=I(e,v[6]);int a7=I(e,v[7]);int a8=I(e,v[8]);int a9=I(e,v[9]);p_blitFramebuffer(a0,a1,a2,a3,a4,a5,a6,a7,a8,a9);return 0;}
static void (*p_clear)(int);
static napi_value f_clear(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);p_clear(a0);return 0;}
static void (*p_clearColor)(float,float,float,float);
static napi_value f_clearColor(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);float a0=(float)D(e,v[0]);float a1=(float)D(e,v[1]);float a2=(float)D(e,v[2]);float a3=(float)D(e,v[3]);p_clearColor(a0,a1,a2,a3);return 0;}
static void (*p_clearStencil)(int);
static napi_value f_clearStencil(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);p_clearStencil(a0);return 0;}
static void (*p_colorMask)(int,int,int,int);
static napi_value f_colorMask(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);int a1=I(e,v[1]);int a2=I(e,v[2]);int a3=I(e,v[3]);p_colorMask(a0,a1,a2,a3);return 0;}
static void (*p_compileShader)(int);
static napi_value f_compileShader(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);p_compileShader(a0);return 0;}
static void (*p_copyTexSubImage2D)(int,int,int,int,int,int,int,int);
static napi_value f_copyTexSubImage2D(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);int a1=I(e,v[1]);int a2=I(e,v[2]);int a3=I(e,v[3]);int a4=I(e,v[4]);int a5=I(e,v[5]);int a6=I(e,v[6]);int a7=I(e,v[7]);p_copyTexSubImage2D(a0,a1,a2,a3,a4,a5,a6,a7);return 0;}
static void (*p_copyTexSubImage3D)(int,int,int,int,int,int,int,int,int);
static napi_value f_copyTexSubImage3D(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);int a1=I(e,v[1]);int a2=I(e,v[2]);int a3=I(e,v[3]);int a4=I(e,v[4]);int a5=I(e,v[5]);int a6=I(e,v[6]);int a7=I(e,v[7]);int a8=I(e,v[8]);p_copyTexSubImage3D(a0,a1,a2,a3,a4,a5,a6,a7,a8);return 0;}
static void (*p_cullFace)(int);
static napi_value f_cullFace(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);p_cullFace(a0);return 0;}
static void (*p_deleteProgram)(int);
static napi_value f_deleteProgram(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);p_deleteProgram(a0);return 0;}
static void (*p_deleteShader)(int);
static napi_value f_deleteShader(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);p_deleteShader(a0);return 0;}
static void (*p_depthFunc)(int);
static napi_value f_depthFunc(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);p_depthFunc(a0);return 0;}
static void (*p_depthMask)(int);
static napi_value f_depthMask(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);p_depthMask(a0);return 0;}
static void (*p_detachShader)(int,int);
static napi_value f_detachShader(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);int a1=I(e,v[1]);p_detachShader(a0,a1);return 0;}
static void (*p_disable)(int);
static napi_value f_disable(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);p_disable(a0);return 0;}
static void (*p_disableVertexAttribArray)(int);
static napi_value f_disableVertexAttribArray(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);p_disableVertexAttribArray(a0);return 0;}
static void (*p_drawArrays)(int,int,int);
static napi_value f_drawArrays(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);int a1=I(e,v[1]);int a2=I(e,v[2]);p_drawArrays(a0,a1,a2);return 0;}
static void (*p_drawArraysInstanced)(int,int,int,int);
static napi_value f_drawArraysInstanced(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);int a1=I(e,v[1]);int a2=I(e,v[2]);int a3=I(e,v[3]);p_drawArraysInstanced(a0,a1,a2,a3);return 0;}
static void (*p_drawElements)(int,int,int,const void*);
static napi_value f_drawElements(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);int a1=I(e,v[1]);int a2=I(e,v[2]);const void*a3=(const void*)(intptr_t)D(e,v[3]);p_drawElements(a0,a1,a2,a3);return 0;}
static void (*p_drawElementsInstanced)(int,int,int,const void*,int);
static napi_value f_drawElementsInstanced(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);int a1=I(e,v[1]);int a2=I(e,v[2]);const void*a3=(const void*)(intptr_t)D(e,v[3]);int a4=I(e,v[4]);p_drawElementsInstanced(a0,a1,a2,a3,a4);return 0;}
static void (*p_enable)(int);
static napi_value f_enable(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);p_enable(a0);return 0;}
static void (*p_enableVertexAttribArray)(int);
static napi_value f_enableVertexAttribArray(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);p_enableVertexAttribArray(a0);return 0;}
static void (*p_finish)(void);
static napi_value f_finish(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);p_finish();return 0;}
static void (*p_flush)(void);
static napi_value f_flush(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);p_flush();return 0;}
static void (*p_framebufferRenderbuffer)(int,int,int,int);
static napi_value f_framebufferRenderbuffer(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);int a1=I(e,v[1]);int a2=I(e,v[2]);int a3=I(e,v[3]);p_framebufferRenderbuffer(a0,a1,a2,a3);return 0;}
static void (*p_framebufferTexture2D)(int,int,int,int,int);
static napi_value f_framebufferTexture2D(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);int a1=I(e,v[1]);int a2=I(e,v[2]);int a3=I(e,v[3]);int a4=I(e,v[4]);p_framebufferTexture2D(a0,a1,a2,a3,a4);return 0;}
static void (*p_framebufferTextureLayer)(int,int,int,int,int);
static napi_value f_framebufferTextureLayer(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);int a1=I(e,v[1]);int a2=I(e,v[2]);int a3=I(e,v[3]);int a4=I(e,v[4]);p_framebufferTextureLayer(a0,a1,a2,a3,a4);return 0;}
static void (*p_frontFace)(int);
static napi_value f_frontFace(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);p_frontFace(a0);return 0;}
static void (*p_generateMipmap)(int);
static napi_value f_generateMipmap(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);p_generateMipmap(a0);return 0;}
static void (*p_lineWidth)(float);
static napi_value f_lineWidth(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);float a0=(float)D(e,v[0]);p_lineWidth(a0);return 0;}
static void (*p_linkProgram)(int);
static napi_value f_linkProgram(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);p_linkProgram(a0);return 0;}
static void (*p_pixelStorei)(int,int);
static napi_value f_pixelStorei(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);int a1=I(e,v[1]);p_pixelStorei(a0,a1);return 0;}
static void (*p_polygonOffset)(float,float);
static napi_value f_polygonOffset(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);float a0=(float)D(e,v[0]);float a1=(float)D(e,v[1]);p_polygonOffset(a0,a1);return 0;}
static void (*p_readBuffer)(int);
static napi_value f_readBuffer(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);p_readBuffer(a0);return 0;}
static void (*p_renderbufferStorage)(int,int,int,int);
static napi_value f_renderbufferStorage(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);int a1=I(e,v[1]);int a2=I(e,v[2]);int a3=I(e,v[3]);p_renderbufferStorage(a0,a1,a2,a3);return 0;}
static void (*p_renderbufferStorageMultisample)(int,int,int,int,int);
static napi_value f_renderbufferStorageMultisample(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);int a1=I(e,v[1]);int a2=I(e,v[2]);int a3=I(e,v[3]);int a4=I(e,v[4]);p_renderbufferStorageMultisample(a0,a1,a2,a3,a4);return 0;}
static void (*p_scissor)(int,int,int,int);
static napi_value f_scissor(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);int a1=I(e,v[1]);int a2=I(e,v[2]);int a3=I(e,v[3]);p_scissor(a0,a1,a2,a3);return 0;}
static void (*p_stencilFunc)(int,int,int);
static napi_value f_stencilFunc(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);int a1=I(e,v[1]);int a2=I(e,v[2]);p_stencilFunc(a0,a1,a2);return 0;}
static void (*p_stencilMask)(int);
static napi_value f_stencilMask(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);p_stencilMask(a0);return 0;}
static void (*p_stencilOp)(int,int,int);
static napi_value f_stencilOp(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);int a1=I(e,v[1]);int a2=I(e,v[2]);p_stencilOp(a0,a1,a2);return 0;}
static void (*p_texParameterf)(int,int,float);
static napi_value f_texParameterf(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);int a1=I(e,v[1]);float a2=(float)D(e,v[2]);p_texParameterf(a0,a1,a2);return 0;}
static void (*p_texParameteri)(int,int,int);
static napi_value f_texParameteri(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);int a1=I(e,v[1]);int a2=I(e,v[2]);p_texParameteri(a0,a1,a2);return 0;}
static void (*p_texStorage2D)(int,int,int,int,int);
static napi_value f_texStorage2D(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);int a1=I(e,v[1]);int a2=I(e,v[2]);int a3=I(e,v[3]);int a4=I(e,v[4]);p_texStorage2D(a0,a1,a2,a3,a4);return 0;}
static void (*p_texStorage3D)(int,int,int,int,int,int);
static napi_value f_texStorage3D(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);int a1=I(e,v[1]);int a2=I(e,v[2]);int a3=I(e,v[3]);int a4=I(e,v[4]);int a5=I(e,v[5]);p_texStorage3D(a0,a1,a2,a3,a4,a5);return 0;}
static void (*p_uniform1f)(int,float);
static napi_value f_uniform1f(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);float a1=(float)D(e,v[1]);p_uniform1f(a0,a1);return 0;}
static void (*p_uniform2f)(int,float,float);
static napi_value f_uniform2f(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);float a1=(float)D(e,v[1]);float a2=(float)D(e,v[2]);p_uniform2f(a0,a1,a2);return 0;}
static void (*p_uniform3f)(int,float,float,float);
static napi_value f_uniform3f(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);float a1=(float)D(e,v[1]);float a2=(float)D(e,v[2]);float a3=(float)D(e,v[3]);p_uniform3f(a0,a1,a2,a3);return 0;}
static void (*p_uniform4f)(int,float,float,float,float);
static napi_value f_uniform4f(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);float a1=(float)D(e,v[1]);float a2=(float)D(e,v[2]);float a3=(float)D(e,v[3]);float a4=(float)D(e,v[4]);p_uniform4f(a0,a1,a2,a3,a4);return 0;}
static void (*p_uniform1i)(int,int);
static napi_value f_uniform1i(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);int a1=I(e,v[1]);p_uniform1i(a0,a1);return 0;}
static void (*p_uniform2i)(int,int,int);
static napi_value f_uniform2i(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);int a1=I(e,v[1]);int a2=I(e,v[2]);p_uniform2i(a0,a1,a2);return 0;}
static void (*p_uniform3i)(int,int,int,int);
static napi_value f_uniform3i(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);int a1=I(e,v[1]);int a2=I(e,v[2]);int a3=I(e,v[3]);p_uniform3i(a0,a1,a2,a3);return 0;}
static void (*p_uniform4i)(int,int,int,int,int);
static napi_value f_uniform4i(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);int a1=I(e,v[1]);int a2=I(e,v[2]);int a3=I(e,v[3]);int a4=I(e,v[4]);p_uniform4i(a0,a1,a2,a3,a4);return 0;}
static void (*p_uniform1ui)(int,int);
static napi_value f_uniform1ui(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);int a1=I(e,v[1]);p_uniform1ui(a0,a1);return 0;}
static void (*p_uniform2ui)(int,int,int);
static napi_value f_uniform2ui(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);int a1=I(e,v[1]);int a2=I(e,v[2]);p_uniform2ui(a0,a1,a2);return 0;}
static void (*p_uniform3ui)(int,int,int,int);
static napi_value f_uniform3ui(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);int a1=I(e,v[1]);int a2=I(e,v[2]);int a3=I(e,v[3]);p_uniform3ui(a0,a1,a2,a3);return 0;}
static void (*p_uniform4ui)(int,int,int,int,int);
static napi_value f_uniform4ui(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);int a1=I(e,v[1]);int a2=I(e,v[2]);int a3=I(e,v[3]);int a4=I(e,v[4]);p_uniform4ui(a0,a1,a2,a3,a4);return 0;}
static void (*p_uniformBlockBinding)(int,int,int);
static napi_value f_uniformBlockBinding(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);int a1=I(e,v[1]);int a2=I(e,v[2]);p_uniformBlockBinding(a0,a1,a2);return 0;}
static void (*p_useProgram)(int);
static napi_value f_useProgram(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);p_useProgram(a0);return 0;}
static void (*p_vertexAttribDivisor)(int,int);
static napi_value f_vertexAttribDivisor(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);int a1=I(e,v[1]);p_vertexAttribDivisor(a0,a1);return 0;}
static void (*p_vertexAttribIPointer)(int,int,int,int,const void*);
static napi_value f_vertexAttribIPointer(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);int a1=I(e,v[1]);int a2=I(e,v[2]);int a3=I(e,v[3]);const void*a4=(const void*)(intptr_t)D(e,v[4]);p_vertexAttribIPointer(a0,a1,a2,a3,a4);return 0;}
static void (*p_vertexAttribPointer)(int,int,int,int,int,const void*);
static napi_value f_vertexAttribPointer(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);int a1=I(e,v[1]);int a2=I(e,v[2]);int a3=I(e,v[3]);int a4=I(e,v[4]);const void*a5=(const void*)(intptr_t)D(e,v[5]);p_vertexAttribPointer(a0,a1,a2,a3,a4,a5);return 0;}
static void (*p_vertexAttrib1f)(int,float);
static napi_value f_vertexAttrib1f(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);float a1=(float)D(e,v[1]);p_vertexAttrib1f(a0,a1);return 0;}
static void (*p_vertexAttrib2f)(int,float,float);
static napi_value f_vertexAttrib2f(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);float a1=(float)D(e,v[1]);float a2=(float)D(e,v[2]);p_vertexAttrib2f(a0,a1,a2);return 0;}
static void (*p_vertexAttrib3f)(int,float,float,float);
static napi_value f_vertexAttrib3f(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);float a1=(float)D(e,v[1]);float a2=(float)D(e,v[2]);float a3=(float)D(e,v[3]);p_vertexAttrib3f(a0,a1,a2,a3);return 0;}
static void (*p_vertexAttrib4f)(int,float,float,float,float);
static napi_value f_vertexAttrib4f(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);float a1=(float)D(e,v[1]);float a2=(float)D(e,v[2]);float a3=(float)D(e,v[3]);float a4=(float)D(e,v[4]);p_vertexAttrib4f(a0,a1,a2,a3,a4);return 0;}
static void (*p_viewport)(int,int,int,int);
static napi_value f_viewport(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);int a1=I(e,v[1]);int a2=I(e,v[2]);int a3=I(e,v[3]);p_viewport(a0,a1,a2,a3);return 0;}
static void (*p_clearDepthf)(float);
static napi_value f_clearDepthf(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);float a0=(float)D(e,v[0]);p_clearDepthf(a0);return 0;}
static int (*p_createProgram)(void);
static napi_value f_createProgram(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int r=p_createProgram();napi_value o;napi_create_int32(e,r,&o);return o;}
static int (*p_createShader)(int);
static napi_value f_createShader(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);int r=p_createShader(a0);napi_value o;napi_create_int32(e,r,&o);return o;}
static int (*p_checkFramebufferStatus)(int);
static napi_value f_checkFramebufferStatus(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);int r=p_checkFramebufferStatus(a0);napi_value o;napi_create_int32(e,r,&o);return o;}
static int (*p_getError)(void);
static napi_value f_getError(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int r=p_getError();napi_value o;napi_create_int32(e,r,&o);return o;}
static int (*p_getAttribLocation)(int,const char*);
static napi_value f_getAttribLocation(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);char a1[512];{size_t l;napi_get_value_string_utf8(e,v[1],a1,512,&l);}int r=p_getAttribLocation(a0,a1);napi_value o;napi_create_int32(e,r,&o);return o;}
static int (*p_getUniformLocation)(int,const char*);
static napi_value f_getUniformLocation(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);char a1[512];{size_t l;napi_get_value_string_utf8(e,v[1],a1,512,&l);}int r=p_getUniformLocation(a0,a1);napi_value o;napi_create_int32(e,r,&o);return o;}
static int (*p_getUniformBlockIndex)(int,const char*);
static napi_value f_getUniformBlockIndex(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);char a1[512];{size_t l;napi_get_value_string_utf8(e,v[1],a1,512,&l);}int r=p_getUniformBlockIndex(a0,a1);napi_value o;napi_create_int32(e,r,&o);return o;}
static int (*p_isEnabled)(int);
static napi_value f_isEnabled(napi_env e,napi_callback_info c){size_t n=12;napi_value v[12];napi_get_cb_info(e,c,&n,v,0,0);int a0=I(e,v[0]);int r=p_isEnabled(a0);napi_value o;napi_create_int32(e,r,&o);return o;}
static void(*p_genTextures)(int,unsigned*);F(genTextures){ARGS unsigned x=0;p_genTextures(1,&x);return N(e,x);}
static void(*p_genBuffers)(int,unsigned*);F(genBuffers){ARGS unsigned x=0;p_genBuffers(1,&x);return N(e,x);}
static void(*p_genFramebuffers)(int,unsigned*);F(genFramebuffers){ARGS unsigned x=0;p_genFramebuffers(1,&x);return N(e,x);}
static void(*p_genRenderbuffers)(int,unsigned*);F(genRenderbuffers){ARGS unsigned x=0;p_genRenderbuffers(1,&x);return N(e,x);}
static void(*p_genVertexArrays)(int,unsigned*);F(genVertexArrays){ARGS unsigned x=0;p_genVertexArrays(1,&x);return N(e,x);}
static void(*p_deleteTextures)(int,unsigned*);F(deleteTextures){ARGS unsigned x=I(e,v[0]);p_deleteTextures(1,&x);return N(e,x);}
static void(*p_deleteBuffers)(int,unsigned*);F(deleteBuffers){ARGS unsigned x=I(e,v[0]);p_deleteBuffers(1,&x);return N(e,x);}
static void(*p_deleteFramebuffers)(int,unsigned*);F(deleteFramebuffers){ARGS unsigned x=I(e,v[0]);p_deleteFramebuffers(1,&x);return N(e,x);}
static void(*p_deleteRenderbuffers)(int,unsigned*);F(deleteRenderbuffers){ARGS unsigned x=I(e,v[0]);p_deleteRenderbuffers(1,&x);return N(e,x);}
static void(*p_deleteVertexArrays)(int,unsigned*);F(deleteVertexArrays){ARGS unsigned x=I(e,v[0]);p_deleteVertexArrays(1,&x);return N(e,x);}
static void(*p_uniform1fv)(int,int,const float*);F(uniform1fv){ARGS size_t l;void*p=B(e,v[1],&l);p_uniform1fv(I(e,v[0]),l/4,p);return 0;}
static void(*p_uniform2fv)(int,int,const float*);F(uniform2fv){ARGS size_t l;void*p=B(e,v[1],&l);p_uniform2fv(I(e,v[0]),l/8,p);return 0;}
static void(*p_uniform3fv)(int,int,const float*);F(uniform3fv){ARGS size_t l;void*p=B(e,v[1],&l);p_uniform3fv(I(e,v[0]),l/12,p);return 0;}
static void(*p_uniform4fv)(int,int,const float*);F(uniform4fv){ARGS size_t l;void*p=B(e,v[1],&l);p_uniform4fv(I(e,v[0]),l/16,p);return 0;}
static void(*p_uniform1iv)(int,int,const int*);F(uniform1iv){ARGS size_t l;void*p=B(e,v[1],&l);p_uniform1iv(I(e,v[0]),l/4,p);return 0;}
static void(*p_uniform2iv)(int,int,const int*);F(uniform2iv){ARGS size_t l;void*p=B(e,v[1],&l);p_uniform2iv(I(e,v[0]),l/8,p);return 0;}
static void(*p_uniform3iv)(int,int,const int*);F(uniform3iv){ARGS size_t l;void*p=B(e,v[1],&l);p_uniform3iv(I(e,v[0]),l/12,p);return 0;}
static void(*p_uniform4iv)(int,int,const int*);F(uniform4iv){ARGS size_t l;void*p=B(e,v[1],&l);p_uniform4iv(I(e,v[0]),l/16,p);return 0;}
static void(*p_uniformMatrix2fv)(int,int,unsigned char,const float*);F(uniformMatrix2fv){ARGS size_t l;void*p=B(e,v[2],&l);p_uniformMatrix2fv(I(e,v[0]),l/16,I(e,v[1]),p);return 0;}
static void(*p_uniformMatrix3fv)(int,int,unsigned char,const float*);F(uniformMatrix3fv){ARGS size_t l;void*p=B(e,v[2],&l);p_uniformMatrix3fv(I(e,v[0]),l/36,I(e,v[1]),p);return 0;}
static void(*p_uniformMatrix4fv)(int,int,unsigned char,const float*);F(uniformMatrix4fv){ARGS size_t l;void*p=B(e,v[2],&l);p_uniformMatrix4fv(I(e,v[0]),l/64,I(e,v[1]),p);return 0;}
static void(*p_shaderSource)(int,int,const char**,const int*);
static void(*p_getShaderiv)(int,int,int*);
static void(*p_getProgramiv)(int,int,int*);
static void(*p_getShaderInfoLog)(int,int,int*,char*);
static void(*p_getProgramInfoLog)(int,int,int*,char*);
static void(*p_getActiveUniform)(int,int,int,int*,int*,int*,char*);
static void(*p_getActiveAttrib)(int,int,int,int*,int*,int*,char*);
static void(*p_bufferData)(int,intptr_t,const void*,int);
static void(*p_bufferSubData)(int,intptr_t,intptr_t,const void*);
static void(*p_texImage2D)(int,int,int,int,int,int,int,int,const void*);
static void(*p_texSubImage2D)(int,int,int,int,int,int,int,int,const void*);
static void(*p_texImage3D)(int,int,int,int,int,int,int,int,int,const void*);
static void(*p_texSubImage3D)(int,int,int,int,int,int,int,int,int,int,const void*);
static void(*p_readPixels)(int,int,int,int,int,int,void*);
static void(*p_drawBuffers)(int,const int*);
static void(*p_getIntegerv)(int,int*);
static const char*(*p_getString)(int);
static void(*p_invalidateFramebuffer)(int,int,const int*);
static void(*p_clearBufferiv)(int,int,const int*);
static void(*p_clearBufferuiv)(int,int,const unsigned*);
static void(*p_clearBufferfv)(int,int,const float*);
static void(*p_texParameteriv)(int,int,const int*);
F(shaderSource){ARGS size_t l;napi_get_value_string_utf8(e,v[1],0,0,&l);char*s=malloc(l+1);napi_get_value_string_utf8(e,v[1],s,l+1,&l);int L=l;const char*q=s;p_shaderSource(I(e,v[0]),1,&q,&L);free(s);return 0;}
F(getShaderiv){ARGS int x=0;p_getShaderiv(I(e,v[0]),I(e,v[1]),&x);return N(e,x);}
F(getProgramiv){ARGS int x=0;p_getProgramiv(I(e,v[0]),I(e,v[1]),&x);return N(e,x);}
F(getShaderInfoLog){ARGS static char b[65536];int l=0;b[0]=0;p_getShaderInfoLog(I(e,v[0]),65536,&l,b);return S(e,b);}
F(getProgramInfoLog){ARGS static char b[65536];int l=0;b[0]=0;p_getProgramInfoLog(I(e,v[0]),65536,&l,b);return S(e,b);}
static napi_value act(napi_env e,int s,int t,char*b){napi_value o;napi_create_object(e,&o);napi_set_named_property(e,o,"size",N(e,s));napi_set_named_property(e,o,"type",N(e,t));napi_set_named_property(e,o,"name",S(e,b));return o;}
F(getActiveUniform){ARGS int l,s,t;char b[512];p_getActiveUniform(I(e,v[0]),I(e,v[1]),512,&l,&s,&t,b);return act(e,s,t,b);}
F(getActiveAttrib){ARGS int l,s,t;char b[512];p_getActiveAttrib(I(e,v[0]),I(e,v[1]),512,&l,&s,&t,b);return act(e,s,t,b);}
F(bufferData){ARGS size_t l;void*p=B(e,v[1],&l);if(!p)l=(size_t)D(e,v[1]);p_bufferData(I(e,v[0]),l,p,I(e,v[2]));return 0;}
F(bufferSubData){ARGS size_t l;void*p=B(e,v[2],&l);p_bufferSubData(I(e,v[0]),(intptr_t)D(e,v[1]),l,p);return 0;}
#define A(k) I(e,v[k])
F(texImage2D){ARGS p_texImage2D(A(0),A(1),A(2),A(3),A(4),A(5),A(6),A(7),B(e,v[8],0));return 0;}
F(texSubImage2D){ARGS p_texSubImage2D(A(0),A(1),A(2),A(3),A(4),A(5),A(6),A(7),B(e,v[8],0));return 0;}
F(texImage3D){ARGS p_texImage3D(A(0),A(1),A(2),A(3),A(4),A(5),A(6),A(7),A(8),B(e,v[9],0));return 0;}
F(texSubImage3D){ARGS p_texSubImage3D(A(0),A(1),A(2),A(3),A(4),A(5),A(6),A(7),A(8),A(9),B(e,v[10],0));return 0;}
F(readPixels){ARGS p_readPixels(A(0),A(1),A(2),A(3),A(4),A(5),B(e,v[6],0));return 0;}
F(drawBuffers){ARGS size_t l;void*p=B(e,v[0],&l);p_drawBuffers(l/4,p);return 0;}
F(getIntegerv){ARGS int x[16]={0};p_getIntegerv(A(0),x);return N(e,x[0]);}
F(getString){ARGS return S(e,p_getString(A(0)));}
/* Une deuxième scène sur la même toile : Mesa se plaint à X de la toile de papier, sans conséquence. */
static int tait(Display*d,XErrorEvent*e){return 0;}
F(init){ARGS int w=A(0),h=A(1);void*L=dlopen("libGL.so.1",RTLD_NOW|RTLD_GLOBAL);if(!L)return S(e,dlerror());
 void*(*ga)(const char*)=dlsym(L,"glXGetProcAddressARB");Display*d=XOpenDisplay(0);XSetErrorHandler(tait);if(!d)return S(e,"pas d'écran X");
 void**(*cf)(Display*,int,const int*,int*)=dlsym(L,"glXChooseFBConfig");unsigned long(*pb)(Display*,void*,const int*)=dlsym(L,"glXCreatePbuffer");int(*mc)(Display*,unsigned long,void*)=dlsym(L,"glXMakeCurrent");
 int at[]={0x8010,4,0x8011,1,8,8,9,8,10,8,11,8,12,24,13,8,0};int k=0;void**fb=cf(d,DefaultScreen(d),at,&k);if(!k)return S(e,"pas de FBConfig");
 int pa[]={0x8041,w,0x8040,h,0};unsigned long P=pb(d,fb[0],pa);void*(*cc)(Display*,void*,void*,int,const int*)=ga("glXCreateContextAttribsARB");int ca[]={0x2091,3,0x2092,2,0x9126,4,0};void*x=cc(d,fb[0],0,1,ca);if(!x)return S(e,"pas de contexte");if(!mc(d,P,x))return S(e,"MakeCurrent");
 p_activeTexture=ga("glActiveTexture");p_attachShader=ga("glAttachShader");p_bindAttribLocation=ga("glBindAttribLocation");p_bindBuffer=ga("glBindBuffer");p_bindBufferBase=ga("glBindBufferBase");p_bindFramebuffer=ga("glBindFramebuffer");p_bindRenderbuffer=ga("glBindRenderbuffer");p_bindTexture=ga("glBindTexture");p_bindVertexArray=ga("glBindVertexArray");p_blendColor=ga("glBlendColor");p_blendEquation=ga("glBlendEquation");p_blendEquationSeparate=ga("glBlendEquationSeparate");p_blendFunc=ga("glBlendFunc");p_blendFuncSeparate=ga("glBlendFuncSeparate");p_blitFramebuffer=ga("glBlitFramebuffer");p_clear=ga("glClear");p_clearColor=ga("glClearColor");p_clearStencil=ga("glClearStencil");p_colorMask=ga("glColorMask");p_compileShader=ga("glCompileShader");p_copyTexSubImage2D=ga("glCopyTexSubImage2D");p_copyTexSubImage3D=ga("glCopyTexSubImage3D");p_cullFace=ga("glCullFace");p_deleteProgram=ga("glDeleteProgram");p_deleteShader=ga("glDeleteShader");p_depthFunc=ga("glDepthFunc");p_depthMask=ga("glDepthMask");p_detachShader=ga("glDetachShader");p_disable=ga("glDisable");p_disableVertexAttribArray=ga("glDisableVertexAttribArray");p_drawArrays=ga("glDrawArrays");p_drawArraysInstanced=ga("glDrawArraysInstanced");p_drawElements=ga("glDrawElements");p_drawElementsInstanced=ga("glDrawElementsInstanced");p_enable=ga("glEnable");p_enableVertexAttribArray=ga("glEnableVertexAttribArray");p_finish=ga("glFinish");p_flush=ga("glFlush");p_framebufferRenderbuffer=ga("glFramebufferRenderbuffer");p_framebufferTexture2D=ga("glFramebufferTexture2D");p_framebufferTextureLayer=ga("glFramebufferTextureLayer");p_frontFace=ga("glFrontFace");p_generateMipmap=ga("glGenerateMipmap");p_lineWidth=ga("glLineWidth");p_linkProgram=ga("glLinkProgram");p_pixelStorei=ga("glPixelStorei");p_polygonOffset=ga("glPolygonOffset");p_readBuffer=ga("glReadBuffer");p_renderbufferStorage=ga("glRenderbufferStorage");p_renderbufferStorageMultisample=ga("glRenderbufferStorageMultisample");p_scissor=ga("glScissor");p_stencilFunc=ga("glStencilFunc");p_stencilMask=ga("glStencilMask");p_stencilOp=ga("glStencilOp");p_texParameterf=ga("glTexParameterf");p_texParameteri=ga("glTexParameteri");p_texStorage2D=ga("glTexStorage2D");p_texStorage3D=ga("glTexStorage3D");p_uniform1f=ga("glUniform1f");p_uniform2f=ga("glUniform2f");p_uniform3f=ga("glUniform3f");p_uniform4f=ga("glUniform4f");p_uniform1i=ga("glUniform1i");p_uniform2i=ga("glUniform2i");p_uniform3i=ga("glUniform3i");p_uniform4i=ga("glUniform4i");p_uniform1ui=ga("glUniform1ui");p_uniform2ui=ga("glUniform2ui");p_uniform3ui=ga("glUniform3ui");p_uniform4ui=ga("glUniform4ui");p_uniformBlockBinding=ga("glUniformBlockBinding");p_useProgram=ga("glUseProgram");p_vertexAttribDivisor=ga("glVertexAttribDivisor");p_vertexAttribIPointer=ga("glVertexAttribIPointer");p_vertexAttribPointer=ga("glVertexAttribPointer");p_vertexAttrib1f=ga("glVertexAttrib1f");p_vertexAttrib2f=ga("glVertexAttrib2f");p_vertexAttrib3f=ga("glVertexAttrib3f");p_vertexAttrib4f=ga("glVertexAttrib4f");p_viewport=ga("glViewport");p_clearDepthf=ga("glClearDepthf");p_createProgram=ga("glCreateProgram");p_createShader=ga("glCreateShader");p_checkFramebufferStatus=ga("glCheckFramebufferStatus");p_getError=ga("glGetError");p_getAttribLocation=ga("glGetAttribLocation");p_getUniformLocation=ga("glGetUniformLocation");p_getUniformBlockIndex=ga("glGetUniformBlockIndex");p_isEnabled=ga("glIsEnabled");p_genTextures=ga("glGenTextures");p_genBuffers=ga("glGenBuffers");p_genFramebuffers=ga("glGenFramebuffers");p_genRenderbuffers=ga("glGenRenderbuffers");p_genVertexArrays=ga("glGenVertexArrays");p_deleteTextures=ga("glDeleteTextures");p_deleteBuffers=ga("glDeleteBuffers");p_deleteFramebuffers=ga("glDeleteFramebuffers");p_deleteRenderbuffers=ga("glDeleteRenderbuffers");p_deleteVertexArrays=ga("glDeleteVertexArrays");p_uniform1fv=ga("glUniform1fv");p_uniform2fv=ga("glUniform2fv");p_uniform3fv=ga("glUniform3fv");p_uniform4fv=ga("glUniform4fv");p_uniform1iv=ga("glUniform1iv");p_uniform2iv=ga("glUniform2iv");p_uniform3iv=ga("glUniform3iv");p_uniform4iv=ga("glUniform4iv");p_uniformMatrix2fv=ga("glUniformMatrix2fv");p_uniformMatrix3fv=ga("glUniformMatrix3fv");p_uniformMatrix4fv=ga("glUniformMatrix4fv");p_shaderSource=ga("glShaderSource");p_getShaderiv=ga("glGetShaderiv");p_getProgramiv=ga("glGetProgramiv");p_getShaderInfoLog=ga("glGetShaderInfoLog");p_getProgramInfoLog=ga("glGetProgramInfoLog");p_getActiveUniform=ga("glGetActiveUniform");p_getActiveAttrib=ga("glGetActiveAttrib");p_bufferData=ga("glBufferData");p_bufferSubData=ga("glBufferSubData");p_texImage2D=ga("glTexImage2D");p_texSubImage2D=ga("glTexSubImage2D");p_texImage3D=ga("glTexImage3D");p_texSubImage3D=ga("glTexSubImage3D");p_readPixels=ga("glReadPixels");p_drawBuffers=ga("glDrawBuffers");p_getIntegerv=ga("glGetIntegerv");p_getString=ga("glGetString");p_invalidateFramebuffer=ga("glInvalidateFramebuffer");p_clearBufferiv=ga("glClearBufferiv");p_clearBufferuiv=ga("glClearBufferuiv");p_clearBufferfv=ga("glClearBufferfv");p_texParameteriv=ga("glTexParameteriv");
 return S(e,p_getString(0x1F02));}
NAPI_MODULE_INIT(){napi_value f;
napi_create_function(env,"activeTexture",NAPI_AUTO_LENGTH,f_activeTexture,0,&f);napi_set_named_property(env,exports,"activeTexture",f);
napi_create_function(env,"attachShader",NAPI_AUTO_LENGTH,f_attachShader,0,&f);napi_set_named_property(env,exports,"attachShader",f);
napi_create_function(env,"bindAttribLocation",NAPI_AUTO_LENGTH,f_bindAttribLocation,0,&f);napi_set_named_property(env,exports,"bindAttribLocation",f);
napi_create_function(env,"bindBuffer",NAPI_AUTO_LENGTH,f_bindBuffer,0,&f);napi_set_named_property(env,exports,"bindBuffer",f);
napi_create_function(env,"bindBufferBase",NAPI_AUTO_LENGTH,f_bindBufferBase,0,&f);napi_set_named_property(env,exports,"bindBufferBase",f);
napi_create_function(env,"bindFramebuffer",NAPI_AUTO_LENGTH,f_bindFramebuffer,0,&f);napi_set_named_property(env,exports,"bindFramebuffer",f);
napi_create_function(env,"bindRenderbuffer",NAPI_AUTO_LENGTH,f_bindRenderbuffer,0,&f);napi_set_named_property(env,exports,"bindRenderbuffer",f);
napi_create_function(env,"bindTexture",NAPI_AUTO_LENGTH,f_bindTexture,0,&f);napi_set_named_property(env,exports,"bindTexture",f);
napi_create_function(env,"bindVertexArray",NAPI_AUTO_LENGTH,f_bindVertexArray,0,&f);napi_set_named_property(env,exports,"bindVertexArray",f);
napi_create_function(env,"blendColor",NAPI_AUTO_LENGTH,f_blendColor,0,&f);napi_set_named_property(env,exports,"blendColor",f);
napi_create_function(env,"blendEquation",NAPI_AUTO_LENGTH,f_blendEquation,0,&f);napi_set_named_property(env,exports,"blendEquation",f);
napi_create_function(env,"blendEquationSeparate",NAPI_AUTO_LENGTH,f_blendEquationSeparate,0,&f);napi_set_named_property(env,exports,"blendEquationSeparate",f);
napi_create_function(env,"blendFunc",NAPI_AUTO_LENGTH,f_blendFunc,0,&f);napi_set_named_property(env,exports,"blendFunc",f);
napi_create_function(env,"blendFuncSeparate",NAPI_AUTO_LENGTH,f_blendFuncSeparate,0,&f);napi_set_named_property(env,exports,"blendFuncSeparate",f);
napi_create_function(env,"blitFramebuffer",NAPI_AUTO_LENGTH,f_blitFramebuffer,0,&f);napi_set_named_property(env,exports,"blitFramebuffer",f);
napi_create_function(env,"clear",NAPI_AUTO_LENGTH,f_clear,0,&f);napi_set_named_property(env,exports,"clear",f);
napi_create_function(env,"clearColor",NAPI_AUTO_LENGTH,f_clearColor,0,&f);napi_set_named_property(env,exports,"clearColor",f);
napi_create_function(env,"clearStencil",NAPI_AUTO_LENGTH,f_clearStencil,0,&f);napi_set_named_property(env,exports,"clearStencil",f);
napi_create_function(env,"colorMask",NAPI_AUTO_LENGTH,f_colorMask,0,&f);napi_set_named_property(env,exports,"colorMask",f);
napi_create_function(env,"compileShader",NAPI_AUTO_LENGTH,f_compileShader,0,&f);napi_set_named_property(env,exports,"compileShader",f);
napi_create_function(env,"copyTexSubImage2D",NAPI_AUTO_LENGTH,f_copyTexSubImage2D,0,&f);napi_set_named_property(env,exports,"copyTexSubImage2D",f);
napi_create_function(env,"copyTexSubImage3D",NAPI_AUTO_LENGTH,f_copyTexSubImage3D,0,&f);napi_set_named_property(env,exports,"copyTexSubImage3D",f);
napi_create_function(env,"cullFace",NAPI_AUTO_LENGTH,f_cullFace,0,&f);napi_set_named_property(env,exports,"cullFace",f);
napi_create_function(env,"deleteProgram",NAPI_AUTO_LENGTH,f_deleteProgram,0,&f);napi_set_named_property(env,exports,"deleteProgram",f);
napi_create_function(env,"deleteShader",NAPI_AUTO_LENGTH,f_deleteShader,0,&f);napi_set_named_property(env,exports,"deleteShader",f);
napi_create_function(env,"depthFunc",NAPI_AUTO_LENGTH,f_depthFunc,0,&f);napi_set_named_property(env,exports,"depthFunc",f);
napi_create_function(env,"depthMask",NAPI_AUTO_LENGTH,f_depthMask,0,&f);napi_set_named_property(env,exports,"depthMask",f);
napi_create_function(env,"detachShader",NAPI_AUTO_LENGTH,f_detachShader,0,&f);napi_set_named_property(env,exports,"detachShader",f);
napi_create_function(env,"disable",NAPI_AUTO_LENGTH,f_disable,0,&f);napi_set_named_property(env,exports,"disable",f);
napi_create_function(env,"disableVertexAttribArray",NAPI_AUTO_LENGTH,f_disableVertexAttribArray,0,&f);napi_set_named_property(env,exports,"disableVertexAttribArray",f);
napi_create_function(env,"drawArrays",NAPI_AUTO_LENGTH,f_drawArrays,0,&f);napi_set_named_property(env,exports,"drawArrays",f);
napi_create_function(env,"drawArraysInstanced",NAPI_AUTO_LENGTH,f_drawArraysInstanced,0,&f);napi_set_named_property(env,exports,"drawArraysInstanced",f);
napi_create_function(env,"drawElements",NAPI_AUTO_LENGTH,f_drawElements,0,&f);napi_set_named_property(env,exports,"drawElements",f);
napi_create_function(env,"drawElementsInstanced",NAPI_AUTO_LENGTH,f_drawElementsInstanced,0,&f);napi_set_named_property(env,exports,"drawElementsInstanced",f);
napi_create_function(env,"enable",NAPI_AUTO_LENGTH,f_enable,0,&f);napi_set_named_property(env,exports,"enable",f);
napi_create_function(env,"enableVertexAttribArray",NAPI_AUTO_LENGTH,f_enableVertexAttribArray,0,&f);napi_set_named_property(env,exports,"enableVertexAttribArray",f);
napi_create_function(env,"finish",NAPI_AUTO_LENGTH,f_finish,0,&f);napi_set_named_property(env,exports,"finish",f);
napi_create_function(env,"flush",NAPI_AUTO_LENGTH,f_flush,0,&f);napi_set_named_property(env,exports,"flush",f);
napi_create_function(env,"framebufferRenderbuffer",NAPI_AUTO_LENGTH,f_framebufferRenderbuffer,0,&f);napi_set_named_property(env,exports,"framebufferRenderbuffer",f);
napi_create_function(env,"framebufferTexture2D",NAPI_AUTO_LENGTH,f_framebufferTexture2D,0,&f);napi_set_named_property(env,exports,"framebufferTexture2D",f);
napi_create_function(env,"framebufferTextureLayer",NAPI_AUTO_LENGTH,f_framebufferTextureLayer,0,&f);napi_set_named_property(env,exports,"framebufferTextureLayer",f);
napi_create_function(env,"frontFace",NAPI_AUTO_LENGTH,f_frontFace,0,&f);napi_set_named_property(env,exports,"frontFace",f);
napi_create_function(env,"generateMipmap",NAPI_AUTO_LENGTH,f_generateMipmap,0,&f);napi_set_named_property(env,exports,"generateMipmap",f);
napi_create_function(env,"lineWidth",NAPI_AUTO_LENGTH,f_lineWidth,0,&f);napi_set_named_property(env,exports,"lineWidth",f);
napi_create_function(env,"linkProgram",NAPI_AUTO_LENGTH,f_linkProgram,0,&f);napi_set_named_property(env,exports,"linkProgram",f);
napi_create_function(env,"pixelStorei",NAPI_AUTO_LENGTH,f_pixelStorei,0,&f);napi_set_named_property(env,exports,"pixelStorei",f);
napi_create_function(env,"polygonOffset",NAPI_AUTO_LENGTH,f_polygonOffset,0,&f);napi_set_named_property(env,exports,"polygonOffset",f);
napi_create_function(env,"readBuffer",NAPI_AUTO_LENGTH,f_readBuffer,0,&f);napi_set_named_property(env,exports,"readBuffer",f);
napi_create_function(env,"renderbufferStorage",NAPI_AUTO_LENGTH,f_renderbufferStorage,0,&f);napi_set_named_property(env,exports,"renderbufferStorage",f);
napi_create_function(env,"renderbufferStorageMultisample",NAPI_AUTO_LENGTH,f_renderbufferStorageMultisample,0,&f);napi_set_named_property(env,exports,"renderbufferStorageMultisample",f);
napi_create_function(env,"scissor",NAPI_AUTO_LENGTH,f_scissor,0,&f);napi_set_named_property(env,exports,"scissor",f);
napi_create_function(env,"stencilFunc",NAPI_AUTO_LENGTH,f_stencilFunc,0,&f);napi_set_named_property(env,exports,"stencilFunc",f);
napi_create_function(env,"stencilMask",NAPI_AUTO_LENGTH,f_stencilMask,0,&f);napi_set_named_property(env,exports,"stencilMask",f);
napi_create_function(env,"stencilOp",NAPI_AUTO_LENGTH,f_stencilOp,0,&f);napi_set_named_property(env,exports,"stencilOp",f);
napi_create_function(env,"texParameterf",NAPI_AUTO_LENGTH,f_texParameterf,0,&f);napi_set_named_property(env,exports,"texParameterf",f);
napi_create_function(env,"texParameteri",NAPI_AUTO_LENGTH,f_texParameteri,0,&f);napi_set_named_property(env,exports,"texParameteri",f);
napi_create_function(env,"texStorage2D",NAPI_AUTO_LENGTH,f_texStorage2D,0,&f);napi_set_named_property(env,exports,"texStorage2D",f);
napi_create_function(env,"texStorage3D",NAPI_AUTO_LENGTH,f_texStorage3D,0,&f);napi_set_named_property(env,exports,"texStorage3D",f);
napi_create_function(env,"uniform1f",NAPI_AUTO_LENGTH,f_uniform1f,0,&f);napi_set_named_property(env,exports,"uniform1f",f);
napi_create_function(env,"uniform2f",NAPI_AUTO_LENGTH,f_uniform2f,0,&f);napi_set_named_property(env,exports,"uniform2f",f);
napi_create_function(env,"uniform3f",NAPI_AUTO_LENGTH,f_uniform3f,0,&f);napi_set_named_property(env,exports,"uniform3f",f);
napi_create_function(env,"uniform4f",NAPI_AUTO_LENGTH,f_uniform4f,0,&f);napi_set_named_property(env,exports,"uniform4f",f);
napi_create_function(env,"uniform1i",NAPI_AUTO_LENGTH,f_uniform1i,0,&f);napi_set_named_property(env,exports,"uniform1i",f);
napi_create_function(env,"uniform2i",NAPI_AUTO_LENGTH,f_uniform2i,0,&f);napi_set_named_property(env,exports,"uniform2i",f);
napi_create_function(env,"uniform3i",NAPI_AUTO_LENGTH,f_uniform3i,0,&f);napi_set_named_property(env,exports,"uniform3i",f);
napi_create_function(env,"uniform4i",NAPI_AUTO_LENGTH,f_uniform4i,0,&f);napi_set_named_property(env,exports,"uniform4i",f);
napi_create_function(env,"uniform1ui",NAPI_AUTO_LENGTH,f_uniform1ui,0,&f);napi_set_named_property(env,exports,"uniform1ui",f);
napi_create_function(env,"uniform2ui",NAPI_AUTO_LENGTH,f_uniform2ui,0,&f);napi_set_named_property(env,exports,"uniform2ui",f);
napi_create_function(env,"uniform3ui",NAPI_AUTO_LENGTH,f_uniform3ui,0,&f);napi_set_named_property(env,exports,"uniform3ui",f);
napi_create_function(env,"uniform4ui",NAPI_AUTO_LENGTH,f_uniform4ui,0,&f);napi_set_named_property(env,exports,"uniform4ui",f);
napi_create_function(env,"uniformBlockBinding",NAPI_AUTO_LENGTH,f_uniformBlockBinding,0,&f);napi_set_named_property(env,exports,"uniformBlockBinding",f);
napi_create_function(env,"useProgram",NAPI_AUTO_LENGTH,f_useProgram,0,&f);napi_set_named_property(env,exports,"useProgram",f);
napi_create_function(env,"vertexAttribDivisor",NAPI_AUTO_LENGTH,f_vertexAttribDivisor,0,&f);napi_set_named_property(env,exports,"vertexAttribDivisor",f);
napi_create_function(env,"vertexAttribIPointer",NAPI_AUTO_LENGTH,f_vertexAttribIPointer,0,&f);napi_set_named_property(env,exports,"vertexAttribIPointer",f);
napi_create_function(env,"vertexAttribPointer",NAPI_AUTO_LENGTH,f_vertexAttribPointer,0,&f);napi_set_named_property(env,exports,"vertexAttribPointer",f);
napi_create_function(env,"vertexAttrib1f",NAPI_AUTO_LENGTH,f_vertexAttrib1f,0,&f);napi_set_named_property(env,exports,"vertexAttrib1f",f);
napi_create_function(env,"vertexAttrib2f",NAPI_AUTO_LENGTH,f_vertexAttrib2f,0,&f);napi_set_named_property(env,exports,"vertexAttrib2f",f);
napi_create_function(env,"vertexAttrib3f",NAPI_AUTO_LENGTH,f_vertexAttrib3f,0,&f);napi_set_named_property(env,exports,"vertexAttrib3f",f);
napi_create_function(env,"vertexAttrib4f",NAPI_AUTO_LENGTH,f_vertexAttrib4f,0,&f);napi_set_named_property(env,exports,"vertexAttrib4f",f);
napi_create_function(env,"viewport",NAPI_AUTO_LENGTH,f_viewport,0,&f);napi_set_named_property(env,exports,"viewport",f);
napi_create_function(env,"clearDepthf",NAPI_AUTO_LENGTH,f_clearDepthf,0,&f);napi_set_named_property(env,exports,"clearDepthf",f);
napi_create_function(env,"createProgram",NAPI_AUTO_LENGTH,f_createProgram,0,&f);napi_set_named_property(env,exports,"createProgram",f);
napi_create_function(env,"createShader",NAPI_AUTO_LENGTH,f_createShader,0,&f);napi_set_named_property(env,exports,"createShader",f);
napi_create_function(env,"checkFramebufferStatus",NAPI_AUTO_LENGTH,f_checkFramebufferStatus,0,&f);napi_set_named_property(env,exports,"checkFramebufferStatus",f);
napi_create_function(env,"getError",NAPI_AUTO_LENGTH,f_getError,0,&f);napi_set_named_property(env,exports,"getError",f);
napi_create_function(env,"getAttribLocation",NAPI_AUTO_LENGTH,f_getAttribLocation,0,&f);napi_set_named_property(env,exports,"getAttribLocation",f);
napi_create_function(env,"getUniformLocation",NAPI_AUTO_LENGTH,f_getUniformLocation,0,&f);napi_set_named_property(env,exports,"getUniformLocation",f);
napi_create_function(env,"getUniformBlockIndex",NAPI_AUTO_LENGTH,f_getUniformBlockIndex,0,&f);napi_set_named_property(env,exports,"getUniformBlockIndex",f);
napi_create_function(env,"isEnabled",NAPI_AUTO_LENGTH,f_isEnabled,0,&f);napi_set_named_property(env,exports,"isEnabled",f);
napi_create_function(env,"genTextures",NAPI_AUTO_LENGTH,f_genTextures,0,&f);napi_set_named_property(env,exports,"genTextures",f);
napi_create_function(env,"genBuffers",NAPI_AUTO_LENGTH,f_genBuffers,0,&f);napi_set_named_property(env,exports,"genBuffers",f);
napi_create_function(env,"genFramebuffers",NAPI_AUTO_LENGTH,f_genFramebuffers,0,&f);napi_set_named_property(env,exports,"genFramebuffers",f);
napi_create_function(env,"genRenderbuffers",NAPI_AUTO_LENGTH,f_genRenderbuffers,0,&f);napi_set_named_property(env,exports,"genRenderbuffers",f);
napi_create_function(env,"genVertexArrays",NAPI_AUTO_LENGTH,f_genVertexArrays,0,&f);napi_set_named_property(env,exports,"genVertexArrays",f);
napi_create_function(env,"deleteTextures",NAPI_AUTO_LENGTH,f_deleteTextures,0,&f);napi_set_named_property(env,exports,"deleteTextures",f);
napi_create_function(env,"deleteBuffers",NAPI_AUTO_LENGTH,f_deleteBuffers,0,&f);napi_set_named_property(env,exports,"deleteBuffers",f);
napi_create_function(env,"deleteFramebuffers",NAPI_AUTO_LENGTH,f_deleteFramebuffers,0,&f);napi_set_named_property(env,exports,"deleteFramebuffers",f);
napi_create_function(env,"deleteRenderbuffers",NAPI_AUTO_LENGTH,f_deleteRenderbuffers,0,&f);napi_set_named_property(env,exports,"deleteRenderbuffers",f);
napi_create_function(env,"deleteVertexArrays",NAPI_AUTO_LENGTH,f_deleteVertexArrays,0,&f);napi_set_named_property(env,exports,"deleteVertexArrays",f);
napi_create_function(env,"uniform1fv",NAPI_AUTO_LENGTH,f_uniform1fv,0,&f);napi_set_named_property(env,exports,"uniform1fv",f);
napi_create_function(env,"uniform2fv",NAPI_AUTO_LENGTH,f_uniform2fv,0,&f);napi_set_named_property(env,exports,"uniform2fv",f);
napi_create_function(env,"uniform3fv",NAPI_AUTO_LENGTH,f_uniform3fv,0,&f);napi_set_named_property(env,exports,"uniform3fv",f);
napi_create_function(env,"uniform4fv",NAPI_AUTO_LENGTH,f_uniform4fv,0,&f);napi_set_named_property(env,exports,"uniform4fv",f);
napi_create_function(env,"uniform1iv",NAPI_AUTO_LENGTH,f_uniform1iv,0,&f);napi_set_named_property(env,exports,"uniform1iv",f);
napi_create_function(env,"uniform2iv",NAPI_AUTO_LENGTH,f_uniform2iv,0,&f);napi_set_named_property(env,exports,"uniform2iv",f);
napi_create_function(env,"uniform3iv",NAPI_AUTO_LENGTH,f_uniform3iv,0,&f);napi_set_named_property(env,exports,"uniform3iv",f);
napi_create_function(env,"uniform4iv",NAPI_AUTO_LENGTH,f_uniform4iv,0,&f);napi_set_named_property(env,exports,"uniform4iv",f);
napi_create_function(env,"uniformMatrix2fv",NAPI_AUTO_LENGTH,f_uniformMatrix2fv,0,&f);napi_set_named_property(env,exports,"uniformMatrix2fv",f);
napi_create_function(env,"uniformMatrix3fv",NAPI_AUTO_LENGTH,f_uniformMatrix3fv,0,&f);napi_set_named_property(env,exports,"uniformMatrix3fv",f);
napi_create_function(env,"uniformMatrix4fv",NAPI_AUTO_LENGTH,f_uniformMatrix4fv,0,&f);napi_set_named_property(env,exports,"uniformMatrix4fv",f);
napi_create_function(env,"shaderSource",NAPI_AUTO_LENGTH,f_shaderSource,0,&f);napi_set_named_property(env,exports,"shaderSource",f);
napi_create_function(env,"getShaderiv",NAPI_AUTO_LENGTH,f_getShaderiv,0,&f);napi_set_named_property(env,exports,"getShaderiv",f);
napi_create_function(env,"getProgramiv",NAPI_AUTO_LENGTH,f_getProgramiv,0,&f);napi_set_named_property(env,exports,"getProgramiv",f);
napi_create_function(env,"getShaderInfoLog",NAPI_AUTO_LENGTH,f_getShaderInfoLog,0,&f);napi_set_named_property(env,exports,"getShaderInfoLog",f);
napi_create_function(env,"getProgramInfoLog",NAPI_AUTO_LENGTH,f_getProgramInfoLog,0,&f);napi_set_named_property(env,exports,"getProgramInfoLog",f);
napi_create_function(env,"getActiveUniform",NAPI_AUTO_LENGTH,f_getActiveUniform,0,&f);napi_set_named_property(env,exports,"getActiveUniform",f);
napi_create_function(env,"getActiveAttrib",NAPI_AUTO_LENGTH,f_getActiveAttrib,0,&f);napi_set_named_property(env,exports,"getActiveAttrib",f);
napi_create_function(env,"bufferData",NAPI_AUTO_LENGTH,f_bufferData,0,&f);napi_set_named_property(env,exports,"bufferData",f);
napi_create_function(env,"bufferSubData",NAPI_AUTO_LENGTH,f_bufferSubData,0,&f);napi_set_named_property(env,exports,"bufferSubData",f);
napi_create_function(env,"texImage2D",NAPI_AUTO_LENGTH,f_texImage2D,0,&f);napi_set_named_property(env,exports,"texImage2D",f);
napi_create_function(env,"texSubImage2D",NAPI_AUTO_LENGTH,f_texSubImage2D,0,&f);napi_set_named_property(env,exports,"texSubImage2D",f);
napi_create_function(env,"texImage3D",NAPI_AUTO_LENGTH,f_texImage3D,0,&f);napi_set_named_property(env,exports,"texImage3D",f);
napi_create_function(env,"texSubImage3D",NAPI_AUTO_LENGTH,f_texSubImage3D,0,&f);napi_set_named_property(env,exports,"texSubImage3D",f);
napi_create_function(env,"readPixels",NAPI_AUTO_LENGTH,f_readPixels,0,&f);napi_set_named_property(env,exports,"readPixels",f);
napi_create_function(env,"drawBuffers",NAPI_AUTO_LENGTH,f_drawBuffers,0,&f);napi_set_named_property(env,exports,"drawBuffers",f);
napi_create_function(env,"getIntegerv",NAPI_AUTO_LENGTH,f_getIntegerv,0,&f);napi_set_named_property(env,exports,"getIntegerv",f);
napi_create_function(env,"getString",NAPI_AUTO_LENGTH,f_getString,0,&f);napi_set_named_property(env,exports,"getString",f);
napi_create_function(env,"init",NAPI_AUTO_LENGTH,f_init,0,&f);napi_set_named_property(env,exports,"init",f);
return exports;}